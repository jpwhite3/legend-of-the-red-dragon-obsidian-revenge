/**
 * Phase 10 IGM — The Forest Outhouse.
 *
 * A weathered shack hidden between two leaning oaks. One use per game-day,
 * weighted-random outcome from a small table of LORD-canonical events.
 * Thieving warriors get a small bias toward the rare positive rolls.
 *
 * Outcomes are pure side-effects on the player and (rarely) on the
 * Mate's-Revenge plot graph — the "strange note" can drop the
 * Widow's-Lament plot point as an alternate path for players who
 * skipped the Olivia forest event.
 */
import type { Rng } from '../rng';
import type { GameState } from '../schema';
import type { CombatEvent } from './combat';
import { acquirePlotPoint, hasPlotPoint } from './quest';
import { applyBuff, removeBuffById } from './buffs';

export type OuthouseOutcome = {
	id: string;
	events: CombatEvent[];
};

export type OuthouseResult =
	| { ok: true; outcome: OuthouseOutcome }
	| { ok: false; reason: 'used-today' | 'dead' | 'too-low-level'; levelsShort?: number };

/**
 * The outhouse can snowball a freshly-arrived warrior with day-1 gem drops,
 * so we gate it behind the same level threshold the master roster uses for
 * meaningful progression. Mid-low single digits feels right.
 */
const OUTHOUSE_LEVEL_GATE = 3;

/* -------------------------------------------------------------------------- */
/*                              Outcome catalog                                */
/* -------------------------------------------------------------------------- */

type OuthouseRoll = {
	id: string;
	weight: (state: GameState) => number;
	apply(rng: Rng, state: GameState): OuthouseOutcome;
};

const ROLLS: readonly OuthouseRoll[] = [
	// --- Empty / flavor (boring) -------------------------------------------
	{
		id: 'empty',
		weight: () => 8,
		apply(_rng, _state) {
			return {
				id: 'empty',
				events: [
					{
						kind: 'flavor',
						text: 'You sit a while, find nothing of note, and emerge somewhat refreshed.'
					}
				]
			};
		}
	},
	// --- Coin pouch --------------------------------------------------------
	{
		id: 'burlap-bag',
		weight: () => 6,
		apply(rng, state) {
			const gold = rng.int(5, 20) * Math.max(1, state.player.level);
			state.player.gold += gold;
			return {
				id: 'burlap-bag',
				events: [
					{ kind: 'flavor', text: 'You spy a burlap bag tucked behind the seat.' },
					{ kind: 'reward', text: `You pocket ${gold} gold.` }
				]
			};
		}
	},
	// --- Pile of gems ------------------------------------------------------
	{
		id: 'pile-of-gems',
		weight: (s) => (s.player.className === 'Thieving' ? 5 : 3),
		apply(rng, state) {
			const gems = rng.int(1, 3);
			state.player.gems += gems;
			return {
				id: 'pile-of-gems',
				events: [
					{ kind: 'flavor', text: 'A pile of gems glitters from inside the porcelain bowl.' },
					{ kind: 'reward', text: `You snatch ${gems} gem${gems === 1 ? '' : 's'}.` }
				]
			};
		}
	},
	// --- Magic GemStone (rare, big payout) --------------------------------
	{
		id: 'magic-gemstone',
		weight: (s) => (s.player.className === 'Thieving' ? 2 : 1),
		apply(_rng, state) {
			state.player.gems += 5;
			return {
				id: 'magic-gemstone',
				events: [
					{
						kind: 'flavor',
						text: 'You catch a glint and pry up a loose floorboard. A Magic GemStone, bright as a dying star, sits in the dirt.'
					},
					{ kind: 'reward', text: 'You collect 5 gems.' }
				]
			};
		}
	},
	// --- Sharpen weapon: +1 attack until newday ----------------------------
	{
		id: 'sharpen-weapon',
		weight: () => 4,
		apply(_rng, state) {
			removeBuffById(state, 'outhouse:sharpen');
			applyBuff(state, {
				id: 'outhouse:sharpen',
				label: 'Outhouse Sharpening',
				source: 'igm',
				atkDelta: 2,
				defDelta: 0,
				maxHpDelta: 0
			});
			return {
				id: 'sharpen-weapon',
				events: [
					{
						kind: 'flavor',
						text: 'A whetstone has been left on the bench. You give your weapon a quick edge.'
					},
					{ kind: 'reward', text: '+2 attack until dawn.' }
				]
			};
		}
	},
	// --- Polish armor: +1 defense until newday ----------------------------
	{
		id: 'polish-armor',
		weight: () => 4,
		apply(_rng, state) {
			removeBuffById(state, 'outhouse:polish');
			applyBuff(state, {
				id: 'outhouse:polish',
				label: 'Outhouse Polishing',
				source: 'igm',
				atkDelta: 0,
				defDelta: 2,
				maxHpDelta: 0
			});
			return {
				id: 'polish-armor',
				events: [
					{
						kind: 'flavor',
						text: 'Someone left a tin of armor wax. You polish a few scratches out.'
					},
					{ kind: 'reward', text: '+2 defense until dawn.' }
				]
			};
		}
	},
	// --- Spider on the seat (lose HP) --------------------------------------
	{
		id: 'spider',
		weight: () => 4,
		apply(rng, state) {
			const dmg = rng.int(1, 5);
			state.player.hp = Math.max(0, state.player.hp - dmg);
			if (state.player.hp === 0) state.player.alive = false;
			return {
				id: 'spider',
				events: [{ kind: 'danger', text: `A spider was waiting for warmth. You lose ${dmg} HP.` }]
			};
		}
	},
	// --- Hand reaching up (lose a gem) -------------------------------------
	{
		id: 'reaching-hand',
		weight: () => 3,
		apply(_rng, state) {
			if (state.player.gems > 0) {
				state.player.gems -= 1;
				return {
					id: 'reaching-hand',
					events: [
						{
							kind: 'danger',
							text: 'A grey hand reaches up through the seat and snatches a gem from your purse before vanishing.'
						}
					]
				};
			}
			return {
				id: 'reaching-hand',
				events: [
					{
						kind: 'flavor',
						text: 'A grey hand reaches up through the seat, finds you gemless, and retreats with a curse.'
					}
				]
			};
		}
	},
	// --- Goblin (small fight; flagged surprise=true) -----------------------
	{
		id: 'goblin',
		weight: () => 3,
		apply(rng, state) {
			// Rather than pull in the full combat machinery here, we
			// short-circuit: the goblin is weak, the player wins, with a
			// small HP cost for flavor.
			const dmg = rng.int(2, 6);
			const gold = rng.int(15, 40);
			state.player.hp = Math.max(1, state.player.hp - dmg);
			state.player.gold += gold;
			return {
				id: 'goblin',
				events: [
					{
						kind: 'danger',
						text: 'A goblin springs from the seat with a shriek. You take it apart in two strokes.'
					},
					{ kind: 'damage', text: `You take ${dmg} damage in the scuffle.` },
					{ kind: 'reward', text: `You loot ${gold} gold from its filthy purse.` }
				]
			};
		}
	},
	// --- Strange note (Mate's-Revenge plot bypass) -------------------------
	{
		id: 'strange-note',
		weight: (s) =>
			s.quest.redDragonDefeated &&
			hasPlotPoint(s, 'burned-letter') &&
			!hasPlotPoint(s, 'widows-lament')
				? 4
				: 0,
		apply(_rng, state) {
			acquirePlotPoint(state, 'widows-lament');
			return {
				id: 'strange-note',
				events: [
					{
						kind: 'flavor',
						text: 'A note is tacked to the inside of the door, written in a tear-blotched hand. It tells the story of a black-scaled mate, and a name you do not yet know.'
					},
					{ kind: 'reward', text: "New plot point: The Widow's Lament" }
				]
			};
		}
	}
];

/* -------------------------------------------------------------------------- */
/*                                   Pick                                     */
/* -------------------------------------------------------------------------- */

export function useOuthouse(rng: Rng, state: GameState): OuthouseResult {
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (state.player.level < OUTHOUSE_LEVEL_GATE) {
		return {
			ok: false,
			reason: 'too-low-level',
			levelsShort: OUTHOUSE_LEVEL_GATE - state.player.level
		};
	}
	if (state.igm.forestOuthouse.usesToday > 0) return { ok: false, reason: 'used-today' };

	state.igm.forestOuthouse.usesToday += 1;

	const eligible = ROLLS.filter((r) => r.weight(state) > 0);
	const total = eligible.reduce((sum, r) => sum + r.weight(state), 0);
	const roll = rng.int(0, total - 1);
	let acc = 0;
	for (const r of eligible) {
		acc += r.weight(state);
		if (roll < acc) {
			return { ok: true, outcome: r.apply(rng, state) };
		}
	}
	// Fallback: last eligible.
	return { ok: true, outcome: eligible[eligible.length - 1]!.apply(rng, state) };
}

/** Useful for tests. */
export const OUTHOUSE_OUTCOME_IDS = ROLLS.map((r) => r.id);
