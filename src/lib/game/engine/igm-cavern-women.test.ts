import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import {
	CAVERN_WOMEN_DAILY_CAP,
	STD_TABLE,
	canVisitCavernWomen,
	cureStdCost,
	cureStds,
	visitCavernWomen
} from './igm-cavern-women';

function leveledConsentingWarrior(level = 5, gold = 0) {
	const state = newWarrior({
		name: 'Tester',
		gender: 'Male',
		race: 'Human',
		className: 'Death Knight',
		adultConsent: true
	});
	state.player.level = level;
	state.player.maxHp = 100;
	state.player.hp = 50;
	state.player.gold = gold;
	state.player.alive = true;
	state.meta.adultConsent = true;
	return state;
}

describe('canVisitCavernWomen', () => {
	it('refuses without adult unlock (the most important gate)', () => {
		const state = leveledConsentingWarrior();
		// Force consent off, simulating a player who turned matureContent off
		// in settings even though the warrior consented.
		state.meta.adultConsent = true;
		const gate = canVisitCavernWomen(state, false);
		expect(gate.ok).toBe(false);
		if (!gate.ok) expect(gate.reason).toBe('consent-required');
	});

	it('refuses when the warrior is dead', () => {
		const state = leveledConsentingWarrior();
		state.player.alive = false;
		const gate = canVisitCavernWomen(state, true);
		expect(gate.ok).toBe(false);
		if (!gate.ok) expect(gate.reason).toBe('dead');
	});

	it('refuses when below the cavern level gate', () => {
		const state = leveledConsentingWarrior(3);
		const gate = canVisitCavernWomen(state, true);
		expect(gate.ok).toBe(false);
		if (!gate.ok) expect(gate.reason).toBe('too-low-level');
	});

	it('refuses when cavern turns are exhausted', () => {
		const state = leveledConsentingWarrior();
		state.igm.lordCavern.fightsToday = 5; // CAVERN_TURNS_PER_DAY
		const gate = canVisitCavernWomen(state, true);
		expect(gate.ok).toBe(false);
		if (!gate.ok) expect(gate.reason).toBe('no-cavern-turns');
	});

	it('refuses when the visit cap is hit', () => {
		const state = leveledConsentingWarrior();
		state.igm.cavernWomen.visitsToday = CAVERN_WOMEN_DAILY_CAP;
		const gate = canVisitCavernWomen(state, true);
		expect(gate.ok).toBe(false);
		if (!gate.ok) expect(gate.reason).toBe('daily-cap');
	});

	it('passes when all gates are satisfied', () => {
		expect(canVisitCavernWomen(leveledConsentingWarrior(), true).ok).toBe(true);
	});
});

describe('visitCavernWomen', () => {
	it('refuses to run any state mutation when consent is off', () => {
		const state = leveledConsentingWarrior();
		const before = JSON.parse(JSON.stringify(state));
		const rng = createRng(1);
		const r = visitCavernWomen(rng, state, false);
		expect(r.ok).toBe(false);
		expect(state).toEqual(before);
	});

	it('charges a cavern turn, increments the visit counter, and applies charm + heal', () => {
		const state = leveledConsentingWarrior();
		const beforeCharm = state.player.charm;
		const beforeHp = state.player.hp;
		const beforeCavernTurns = state.igm.lordCavern.fightsToday;
		const r = visitCavernWomen(createRng(42), state, true);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(state.player.charm).toBe(beforeCharm + 1);
		expect(state.player.hp).toBeGreaterThan(beforeHp);
		expect(state.igm.lordCavern.fightsToday).toBe(beforeCavernTurns + 1);
		expect(state.igm.cavernWomen.visitsToday).toBe(1);
		expect(state.daily.laidToday).toContain('cavern-women');
	});

	it('caps healing at maxHp', () => {
		const state = leveledConsentingWarrior();
		state.player.hp = state.player.maxHp - 2; // less than 10% of maxHp missing
		const r = visitCavernWomen(createRng(3), state, true);
		expect(r.ok).toBe(true);
		expect(state.player.hp).toBe(state.player.maxHp);
	});

	it('honors the daily visit cap on second visit', () => {
		const state = leveledConsentingWarrior();
		visitCavernWomen(createRng(1), state, true);
		visitCavernWomen(createRng(2), state, true);
		const third = visitCavernWomen(createRng(3), state, true);
		expect(third.ok).toBe(false);
		if (!third.ok) expect(third.reason).toBe('daily-cap');
	});

	it('can contract an STD from the table given an unlucky RNG', () => {
		// Stub RNG that always rolls below any STD threshold and picks index 0.
		const stubRng = {
			next: () => 0.01,
			int: (lo: number, _hi: number) => lo,
			bell: (lo: number, _hi: number) => lo,
			chance: (_p: number) => true,
			pick<T>(arr: readonly T[]): T {
				return arr[0]!;
			},
			weightedPick<T>(items: readonly { value: T; weight: number }[]): T {
				return items[0]!.value;
			},
			getState: () => 0,
			setState: (_n: number) => {}
		};
		const state = leveledConsentingWarrior();
		const r = visitCavernWomen(stubRng, state, true);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(r.contractedStd).not.toBeNull();
		expect(STD_TABLE).toContain(r.contractedStd!);
		expect(state.romance.stds).toContain(r.contractedStd!);
	});

	it('uses the single-warrior std chance (8%) on the first visit, not the repeat-visit chance (12%)', () => {
		// Roll 0.10 sits between the single-warrior (0.08) and repeat (0.12)
		// thresholds. On the first visit of the day with no marriage the chance
		// must be 0.08, so 0.10 should NOT trigger an STD. If the engine evaluates
		// stdChance() *after* it has already incremented visitsToday, the chance
		// will be 0.12 and this roll will hit — which is the bug we are guarding
		// against.
		const stubRng = {
			next: () => 0.1,
			int: (lo: number, _hi: number) => lo,
			bell: (lo: number, _hi: number) => lo,
			chance: (_p: number) => true,
			pick<T>(arr: readonly T[]): T {
				return arr[0]!;
			},
			weightedPick<T>(items: readonly { value: T; weight: number }[]): T {
				return items[0]!.value;
			},
			getState: () => 0,
			setState: (_n: number) => {}
		};
		const state = leveledConsentingWarrior();
		state.romance.married = false;
		const r = visitCavernWomen(stubRng, state, true);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(r.contractedStd).toBeNull();
		expect(state.romance.stds).toEqual([]);
	});

	it('uses the married chance (5%) on the first visit if married', () => {
		// Roll 0.06 sits between married (0.05) and single (0.08). A married
		// warrior on their first visit must NOT contract.
		const stubRng = {
			next: () => 0.06,
			int: (lo: number, _hi: number) => lo,
			bell: (lo: number, _hi: number) => lo,
			chance: (_p: number) => true,
			pick<T>(arr: readonly T[]): T {
				return arr[0]!;
			},
			weightedPick<T>(items: readonly { value: T; weight: number }[]): T {
				return items[0]!.value;
			},
			getState: () => 0,
			setState: (_n: number) => {}
		};
		const state = leveledConsentingWarrior();
		state.romance.married = true;
		state.romance.spouse = 'violet';
		const r = visitCavernWomen(stubRng, state, true);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(r.contractedStd).toBeNull();
	});

	it('escalates to the repeat-visit chance (12%) on the second visit', () => {
		// First visit at roll 0.99 — clean. Second visit at roll 0.10 — must
		// contract because the repeat threshold is 0.12.
		const visits = [0.99, 0.1];
		let i = 0;
		const stubRng = {
			next: () => visits[i++ % visits.length]!,
			int: (lo: number, _hi: number) => lo,
			bell: (lo: number, _hi: number) => lo,
			chance: (_p: number) => true,
			pick<T>(arr: readonly T[]): T {
				return arr[0]!;
			},
			weightedPick<T>(items: readonly { value: T; weight: number }[]): T {
				return items[0]!.value;
			},
			getState: () => 0,
			setState: (_n: number) => {}
		};
		const state = leveledConsentingWarrior();
		state.romance.married = false;
		const a = visitCavernWomen(stubRng, state, true);
		expect(a.ok).toBe(true);
		if (a.ok) expect(a.contractedStd).toBeNull();
		const b = visitCavernWomen(stubRng, state, true);
		expect(b.ok).toBe(true);
		if (b.ok) expect(b.contractedStd).not.toBeNull();
	});

	it('never adds the same STD twice', () => {
		const stubRng = {
			next: () => 0.01,
			int: (lo: number, _hi: number) => lo,
			bell: (lo: number, _hi: number) => lo,
			chance: (_p: number) => true,
			pick<T>(arr: readonly T[]): T {
				return arr[0]!;
			},
			weightedPick<T>(items: readonly { value: T; weight: number }[]): T {
				return items[0]!.value;
			},
			getState: () => 0,
			setState: (_n: number) => {}
		};
		const state = leveledConsentingWarrior();
		state.romance.stds = [STD_TABLE[0]!];
		const r = visitCavernWomen(stubRng, state, true);
		expect(r.ok).toBe(true);
		if (r.ok && r.contractedStd) {
			expect(r.contractedStd).not.toBe(STD_TABLE[0]);
		}
		// No duplicates introduced.
		expect(state.romance.stds.filter((s) => s === STD_TABLE[0]).length).toBe(1);
	});
});

describe('cureStds', () => {
	it('reports no-ailments when the romance.stds array is empty', () => {
		const state = leveledConsentingWarrior(5, 1000);
		const r = cureStds(state);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('no-ailments');
	});

	it('refuses if the player cannot afford the cure', () => {
		const state = leveledConsentingWarrior(5, 100); // cost = 500 at level 5
		state.romance.stds = [STD_TABLE[0]!];
		const r = cureStds(state);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('not-enough-gold');
		// Player did not lose any gold.
		expect(state.player.gold).toBe(100);
		expect(state.romance.stds).toEqual([STD_TABLE[0]]);
	});

	it('clears all STDs and charges level*100 gold', () => {
		const state = leveledConsentingWarrior(5, 1000);
		state.romance.stds = [STD_TABLE[0]!, STD_TABLE[1]!];
		const cost = cureStdCost(state);
		expect(cost).toBe(500);
		const r = cureStds(state);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(r.cost).toBe(500);
		expect(r.cleared).toEqual([STD_TABLE[0], STD_TABLE[1]]);
		expect(state.romance.stds).toEqual([]);
		expect(state.player.gold).toBe(500);
	});
});
