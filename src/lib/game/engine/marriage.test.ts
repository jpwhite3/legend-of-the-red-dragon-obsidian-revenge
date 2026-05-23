import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import { advanceDay } from './newday';
import { consummateMarriage } from './marriage';

function marriedTo(spouse: 'violet' | 'barak' | 'seth') {
	const state = newWarrior({
		name: 'Test',
		gender: spouse === 'violet' ? 'Male' : 'Female',
		race: 'Human',
		className: 'Death Knight',
		adultConsent: true
	});
	state.player.maxHp = 50;
	state.player.hp = 20;
	state.romance.married = true;
	state.romance.spouse = spouse;
	state.romance.marriedAt = 1_700_000_000_000;
	return state;
}

describe('consummateMarriage', () => {
	it('refuses if mature content is not unlocked', () => {
		const state = marriedTo('violet');
		const r = consummateMarriage(state, false);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('consent-required');
	});

	it('refuses if the warrior is not married', () => {
		const state = newWarrior({
			name: 'Solo',
			gender: 'Male',
			race: 'Human',
			className: 'Mystical',
			adultConsent: true
		});
		const r = consummateMarriage(state, true);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('not-married');
	});

	it('refuses an unsupported spouse', () => {
		const state = marriedTo('violet');
		state.romance.spouse = 'mystery';
		const r = consummateMarriage(state, true);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('unsupported-spouse');
	});

	it('grants +2 charm, full HP, and queues +1 turn for tomorrow on Violet', () => {
		const state = marriedTo('violet');
		const beforeCharm = state.player.charm;
		const r = consummateMarriage(state, true);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(r.spouse).toBe('violet');
		expect(state.player.charm).toBe(beforeCharm + 2);
		expect(state.player.hp).toBe(state.player.maxHp);
		expect(state.daily.pendingTurnBonus).toBe(1);
		expect(state.daily.laidToday).toContain('violet');
	});

	it('refuses a second consummation in the same game-day', () => {
		const state = marriedTo('barak');
		consummateMarriage(state, true);
		const second = consummateMarriage(state, true);
		expect(second.ok).toBe(false);
		if (!second.ok) expect(second.reason).toBe('already-used-today');
	});

	it('carries the pendingTurnBonus through advanceDay (consumed once)', () => {
		const state = marriedTo('seth');
		const r = consummateMarriage(state, true);
		expect(r.ok).toBe(true);
		expect(state.daily.pendingTurnBonus).toBe(1);
		const rng = createRng(7);
		advanceDay(rng, state, '2026-05-20T00:00:00.000Z');
		// Default TURNS_PER_DAY (10) + 1.
		expect(state.daily.turns).toBe(11);
		expect(state.daily.pendingTurnBonus).toBe(0);
		// Calling advanceDay again with no new bonus reverts to base.
		advanceDay(rng, state, '2026-05-21T00:00:00.000Z');
		expect(state.daily.turns).toBe(10);
	});
});
