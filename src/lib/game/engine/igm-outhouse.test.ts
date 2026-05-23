import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import { OUTHOUSE_OUTCOME_IDS, useOuthouse } from './igm-outhouse';
import { hasPlotPoint } from './quest';

const fresh = () => {
	const s = newWarrior({ name: 'Tess', gender: 'Female', race: 'Human', className: 'Thieving' });
	// Move past the outhouse level gate so each test exercises the outcome
	// table directly. The gate is covered by a dedicated test below.
	s.player.level = 5;
	return s;
};

describe('outhouse — gating', () => {
	it('refuses if used today', () => {
		const s = fresh();
		s.igm.forestOuthouse.usesToday = 1;
		expect(useOuthouse(createRng(1), s)).toMatchObject({ ok: false, reason: 'used-today' });
	});

	it('refuses dead players', () => {
		const s = fresh();
		s.player.alive = false;
		expect(useOuthouse(createRng(1), s)).toMatchObject({ ok: false, reason: 'dead' });
	});

	it('refuses level-1 warriors so they cannot snowball gem drops day 1', () => {
		const s = fresh();
		s.player.level = 1;
		expect(useOuthouse(createRng(1), s)).toMatchObject({
			ok: false,
			reason: 'too-low-level',
			levelsShort: 2
		});
	});
});

describe('outhouse — outcomes', () => {
	it('always burns the daily use on success', () => {
		const s = fresh();
		const r = useOuthouse(createRng(7), s);
		expect(r.ok).toBe(true);
		expect(s.igm.forestOuthouse.usesToday).toBe(1);
	});

	it('produces an id from the catalog', () => {
		// Drive 24 distinct seeds and ensure every result.id appears in the
		// public catalog. This catches a fall-through bug where the picker
		// returns a stale roll.
		const ids = new Set<string>();
		for (let seed = 1; seed < 25; seed++) {
			const s = fresh();
			const r = useOuthouse(createRng(seed * 31), s);
			expect(r.ok).toBe(true);
			if (r.ok) ids.add(r.outcome.id);
		}
		for (const id of ids) {
			expect(OUTHOUSE_OUTCOME_IDS).toContain(id);
		}
	});

	it('strange-note path drops the widows-lament plot point only when eligible', () => {
		// Force the gate: redDragonDefeated + burned-letter held, no widows-lament.
		const s = fresh();
		s.quest.redDragonDefeated = true;
		s.quest.plotPoints.push('burned-letter');
		// Find a seed that fires strange-note.
		let fired = false;
		for (let seed = 1; seed < 200 && !fired; seed++) {
			const t = fresh();
			t.quest.redDragonDefeated = true;
			t.quest.plotPoints.push('burned-letter');
			const r = useOuthouse(createRng(seed), t);
			if (r.ok && r.outcome.id === 'strange-note') {
				expect(hasPlotPoint(t, 'widows-lament')).toBe(true);
				fired = true;
			}
		}
		expect(fired).toBe(true);
	});

	it('strange-note path is gated off when ineligible', () => {
		// Without the prereqs, the strange-note outcome is weight 0 and
		// should never appear.
		const seenIds = new Set<string>();
		for (let seed = 1; seed < 200; seed++) {
			const s = fresh();
			const r = useOuthouse(createRng(seed), s);
			if (r.ok) seenIds.add(r.outcome.id);
		}
		expect(seenIds.has('strange-note')).toBe(false);
	});
});
