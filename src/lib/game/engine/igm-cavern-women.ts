/**
 * Phase 14 IGM — The Cavern Women.
 *
 * A LotGD-canon adult sub-area that lives off the LORD Cavern. Settings has
 * advertised this since the first build but the route was never shipped; we
 * ship it here behind the per-warrior 18+ consent flag.
 *
 * Mechanics, by design:
 *   - Costs 1 cavern turn (counted against the same 5-per-day pool as combat).
 *   - 2 visits per day, hard-capped, to avoid trivialising charm grind.
 *   - Every visit: +1 charm, restores 10% of maxHp, +1 laidToday counter.
 *   - 5% / 8% / 12% chance per visit of contracting a fixed-table STD,
 *     scaled by marriage status (married → 5%, single → 8%, repeat-visit-
 *     same-day → 12%). The Healer's Hut clears STDs for `level * 100` gold.
 *
 * All reducers are pure given an Rng. Gating against settings.matureContent
 * is the caller's responsibility — this module never reads UI state.
 */
import type { Rng } from '../rng';
import type { GameState } from '../schema';
import type { CombatEvent } from './combat';
import { CAVERN_LEVEL_GATE, CAVERN_TURNS_PER_DAY } from '../constants';

export const CAVERN_WOMEN_DAILY_CAP = 2;

/** Fixed table of ailments. Stored verbatim on `state.romance.stds`. */
export const STD_TABLE = [
	'fire pox',
	'silverbane chills',
	"gypsy's curse",
	'cavern blight'
] as const;
export type StdName = (typeof STD_TABLE)[number];

export type CavernWomenGate =
	| { ok: true }
	| {
			ok: false;
			reason:
				| 'dead'
				| 'in-combat'
				| 'too-low-level'
				| 'no-cavern-turns'
				| 'daily-cap'
				| 'consent-required';
			levelsShort?: number;
	  };

export type CavernWomenVisitResult =
	| {
			ok: true;
			events: CombatEvent[];
			charmDelta: number;
			healed: number;
			contractedStd: StdName | null;
	  }
	| { ok: false; reason: Exclude<CavernWomenGate, { ok: true }>['reason']; events: CombatEvent[] };

/**
 * Caller passes an `adultUnlocked` flag (typically `isMatureUnlocked(state, settings)`
 * from the settings store). The engine refuses to even check other gates when
 * consent is off, so we never accidentally roll an STD on a non-consenting save.
 */
export function canVisitCavernWomen(state: GameState, adultUnlocked: boolean): CavernWomenGate {
	if (!adultUnlocked) return { ok: false, reason: 'consent-required' };
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (state.world.combat) return { ok: false, reason: 'in-combat' };
	if (state.player.level < CAVERN_LEVEL_GATE) {
		return {
			ok: false,
			reason: 'too-low-level',
			levelsShort: CAVERN_LEVEL_GATE - state.player.level
		};
	}
	if (state.igm.lordCavern.fightsToday >= CAVERN_TURNS_PER_DAY) {
		return { ok: false, reason: 'no-cavern-turns' };
	}
	if (state.igm.cavernWomen.visitsToday >= CAVERN_WOMEN_DAILY_CAP) {
		return { ok: false, reason: 'daily-cap' };
	}
	return { ok: true };
}

/**
 * Per-visit STD risk. Tweaked so a careful married warrior is rarely hit,
 * a careless single warrior takes a noticeable risk, and a repeat-same-day
 * visitor is making poor choices on purpose.
 *
 * IMPORTANT: this MUST be evaluated against the *pre-increment* visits count.
 * "First visit of the day" is visitsToday === 0 before we tick the counter.
 */
function stdChance(state: GameState): number {
	const repeat = state.igm.cavernWomen.visitsToday >= 1;
	if (repeat) return 0.12;
	if (state.romance.married) return 0.05;
	return 0.08;
}

export function visitCavernWomen(
	rng: Rng,
	state: GameState,
	adultUnlocked: boolean
): CavernWomenVisitResult {
	const gate = canVisitCavernWomen(state, adultUnlocked);
	if (!gate.ok) return { ok: false, reason: gate.reason, events: [] };

	// Roll the STD chance BEFORE we tick the visit counter so that the first
	// visit of the day reads `visitsToday === 0` and uses the single/married
	// threshold rather than the repeat-visit one.
	const chance = stdChance(state);

	// Burn a cavern turn AND a cavern-women visit. Both counters tick.
	state.igm.lordCavern.fightsToday += 1;
	state.igm.cavernWomen.visitsToday += 1;

	const charmDelta = 1;
	state.player.charm += charmDelta;

	const heal = Math.ceil(state.player.maxHp * 0.1);
	const before = state.player.hp;
	state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
	const healed = state.player.hp - before;

	if (!state.daily.laidToday.includes('cavern-women')) {
		state.daily.laidToday.push('cavern-women');
	}

	const events: CombatEvent[] = [
		{
			kind: 'flavor',
			text: 'The Cavern Women receive you in a soft red dark. The world recedes for a while.'
		},
		{
			kind: 'reward',
			text: `+${charmDelta} charm${healed > 0 ? `, +${healed} HP restored` : ''}.`
		}
	];

	let contractedStd: StdName | null = null;
	if (rng.next() < chance) {
		const pool = STD_TABLE.filter((name) => !state.romance.stds.includes(name));
		if (pool.length > 0) {
			const pick = pool[rng.int(0, pool.length - 1)]!;
			state.romance.stds.push(pick);
			contractedStd = pick;
			events.push({
				kind: 'danger',
				text: `Days later, you start to itch. You've caught the ${pick}. The healer can cure it — for a price.`
			});
		}
	}

	return { ok: true, events, charmDelta, healed, contractedStd };
}

/* -------------------------------------------------------------------------- */
/*                          Healer-side STD cure                              */
/* -------------------------------------------------------------------------- */

export type CureStdResult =
	| { ok: true; cleared: string[]; cost: number }
	| { ok: false; reason: 'no-ailments' | 'not-enough-gold'; cost: number };

/** Flat cost: level * 100 gold clears every active STD at once. */
export function cureStdCost(state: GameState): number {
	return state.player.level * 100;
}

export function cureStds(state: GameState): CureStdResult {
	const cost = cureStdCost(state);
	if (state.romance.stds.length === 0) return { ok: false, reason: 'no-ailments', cost };
	if (state.player.gold < cost) return { ok: false, reason: 'not-enough-gold', cost };
	const cleared = [...state.romance.stds];
	state.romance.stds = [];
	state.player.gold -= cost;
	return { ok: true, cleared, cost };
}
