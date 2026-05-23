/**
 * Phase 7 — forest events. When a forest search rolls into the 15% event
 * window (see `searchForest`) we draw from this catalog instead of an
 * encounter. Every event:
 *
 *   - has a flat integer `weight` for the weighted-random picker
 *   - optionally `gate`-s itself by gender/class/charm/quest state
 *   - mutates `GameState` via small reducers and returns a list of log
 *     `CombatEvent`s for the UI to splice into the flash log
 *
 * The catalog is intentionally small in v1 (the LORD canon ones plus a
 * single class-advancement event per class). Phase 9 will plug the
 * Mate's-Revenge plot-point hooks into the same picker.
 */
import { type ClassName, SKILL_POINT_CAP } from '../constants';
import type { Rng } from '../rng';
import type { GameState } from '../schema';
import type { CombatEvent } from './combat';
import { acquirePlotPoint, hasPlotPoint } from './quest';
import { PLOT_POINTS_BY_ID } from '$lib/content';

export type EventOutcome = {
	id: string;
	events: CombatEvent[];
};

type ForestEvent = {
	id: string;
	weight: number;
	gate?: (state: GameState) => boolean;
	apply: (rng: Rng, state: GameState) => EventOutcome;
};

/* -------------------------------------------------------------------------- */
/*                              Helper reducers                                */
/* -------------------------------------------------------------------------- */

function grantClassSkillPoint(state: GameState, className: ClassName): boolean {
	const before = state.player.skillPoints[className];
	if (before >= SKILL_POINT_CAP) return false;
	state.player.skillPoints[className] = before + 1;
	return true;
}

/* -------------------------------------------------------------------------- */
/*                              Generic events                                */
/* -------------------------------------------------------------------------- */

const treasureEvent: ForestEvent = {
	id: 'treasure',
	weight: 5,
	apply(rng, state) {
		const gold = rng.int(state.player.level * 5, state.player.level * 25);
		state.player.gold += gold;
		return {
			id: this.id,
			events: [
				{
					kind: 'flavor',
					text: 'You stumble over a half-buried satchel and tip its contents into your purse.'
				},
				{ kind: 'reward', text: `You find ${gold} gold pieces!` }
			]
		};
	}
};

const oldManEvent: ForestEvent = {
	id: 'old-man',
	weight: 3,
	apply(rng, state) {
		// 60% small gold gift, 40% charm boost.
		if (rng.next() < 0.6) {
			const gold = rng.int(5, 15) * state.player.level;
			state.player.gold += gold;
			return {
				id: this.id,
				events: [
					{
						kind: 'flavor',
						text: 'A wizened old man tugs your sleeve. "For luck, friend," he says, pressing coin into your hand.'
					},
					{ kind: 'reward', text: `You receive ${gold} gold.` }
				]
			};
		}
		state.player.charm += 1;
		return {
			id: this.id,
			events: [
				{
					kind: 'flavor',
					text: 'An old man sketches a sigil on your brow. "You will be loved," he murmurs.'
				},
				{ kind: 'reward', text: 'You gain 1 charm.' }
			]
		};
	}
};

const oldHagEvent: ForestEvent = {
	id: 'old-hag',
	weight: 3,
	apply(rng, state) {
		// 50% xp gift (her teaching), 50% small curse (lose a fraction of HP)
		if (rng.next() < 0.5) {
			const xp = rng.int(10, 30) * state.player.level;
			state.player.xp += xp;
			return {
				id: this.id,
				events: [
					{
						kind: 'flavor',
						text: 'An old hag in a moss-covered shawl shows you the proper grip on a blade.'
					},
					{ kind: 'reward', text: `You gain ${xp} experience.` }
				]
			};
		}
		const hpLoss = Math.max(1, Math.min(Math.floor(state.player.maxHp * 0.1), state.player.hp - 1));
		state.player.hp = Math.max(1, state.player.hp - hpLoss);
		return {
			id: this.id,
			events: [
				{
					kind: 'flavor',
					text: 'An old hag spits at your boots. A queasy weight settles into your gut.'
				},
				{ kind: 'danger', text: `You lose ${hpLoss} HP from her curse.` }
			]
		};
	}
};

const fairiesEvent: ForestEvent = {
	id: 'fairies',
	weight: 3,
	apply(_rng, state) {
		const missing = state.player.maxHp - state.player.hp;
		if (missing === 0) {
			return {
				id: this.id,
				events: [
					{
						kind: 'flavor',
						text: 'A cluster of fairies giggles and dusts you with golden pollen — but you needed no healing.'
					}
				]
			};
		}
		const heal = Math.min(missing, Math.ceil(state.player.maxHp * 0.25));
		state.player.hp += heal;
		return {
			id: this.id,
			events: [
				{
					kind: 'flavor',
					text: 'A cluster of fairies surrounds you, sprinkling pollen on your wounds.'
				},
				{ kind: 'reward', text: `You recover ${heal} HP.` }
			]
		};
	}
};

const oliviaEvent: ForestEvent = {
	id: 'olivia',
	weight: 2,
	gate: (s) => s.player.gender === 'Male',
	apply(rng, state) {
		// Olivia the schoolgirl: charm gain, small xp.
		state.player.charm += 1;
		const xp = rng.int(5, 15) * state.player.level;
		state.player.xp += xp;
		return {
			id: this.id,
			events: [
				{
					kind: 'flavor',
					text: 'You round a bend and nearly collide with Olivia, the bright-eyed schoolgirl. She blushes; so do you.'
				},
				{ kind: 'reward', text: 'You gain 1 charm.' },
				{ kind: 'reward', text: `You gain ${xp} experience.` }
			]
		};
	}
};

const maidenInDistressEvent: ForestEvent = {
	id: 'maiden-in-distress',
	weight: 2,
	gate: (s) => s.player.gender === 'Male',
	apply(rng, state) {
		const gold = rng.int(15, 40) * state.player.level;
		state.player.gold += gold;
		state.player.charm += 1;
		return {
			id: this.id,
			events: [
				{
					kind: 'flavor',
					text: 'You scatter a band of brigands menacing a young woman. She presses her purse into your hand and a kiss to your cheek.'
				},
				{ kind: 'reward', text: `You receive ${gold} gold.` },
				{ kind: 'reward', text: 'You gain 1 charm.' }
			]
		};
	}
};

const manInDistressEvent: ForestEvent = {
	id: 'man-in-distress',
	weight: 2,
	gate: (s) => s.player.gender === 'Female',
	apply(rng, state) {
		const gold = rng.int(15, 40) * state.player.level;
		state.player.gold += gold;
		state.player.charm += 1;
		return {
			id: this.id,
			events: [
				{
					kind: 'flavor',
					text: 'You drive off the bandits surrounding a roadworn knight. He pays you in coin and a long, grateful look.'
				},
				{ kind: 'reward', text: `You receive ${gold} gold.` },
				{ kind: 'reward', text: 'You gain 1 charm.' }
			]
		};
	}
};

/* -------------------------------------------------------------------------- */
/*                          Class-advancement events                          */
/* -------------------------------------------------------------------------- */

const deathKnightTrialEvent: ForestEvent = {
	id: 'class.deathknight.trial',
	weight: 4,
	gate: (s) => s.player.className === 'Death Knight',
	apply(_rng, state) {
		state.quest.classChains['Death Knight'].trial += 1;
		state.quest.classChains['Death Knight'].stage = Math.max(
			state.quest.classChains['Death Knight'].stage,
			Math.floor(state.quest.classChains['Death Knight'].trial / 3)
		);
		const gained = grantClassSkillPoint(state, 'Death Knight');
		const events: CombatEvent[] = [
			{
				kind: 'flavor',
				text: 'A skull-helmed warrior emerges from the shadows and silently mirrors your stance until you match him perfectly.'
			}
		];
		if (gained) {
			events.push({ kind: 'reward', text: 'You gain a Death Knight skill point.' });
		} else {
			events.push({
				kind: 'system',
				text: 'Your Death Knight mastery is already at the cap.'
			});
		}
		return { id: this.id, events };
	}
};

const mysticalTomeEvent: ForestEvent = {
	id: 'class.mystical.tome',
	weight: 4,
	gate: (s) => s.player.className === 'Mystical',
	apply(_rng, state) {
		state.quest.classChains.Mystical.tomesRead += 1;
		state.quest.classChains.Mystical.stage = Math.max(
			state.quest.classChains.Mystical.stage,
			Math.floor(state.quest.classChains.Mystical.tomesRead / 3)
		);
		const gained = grantClassSkillPoint(state, 'Mystical');
		const events: CombatEvent[] = [
			{
				kind: 'flavor',
				text: 'A leather tome lies open on a moss-grown stump, its glyphs untouched by rain. You read.'
			}
		];
		if (gained) {
			events.push({ kind: 'reward', text: 'You gain a Mystical skill point.' });
		} else {
			events.push({
				kind: 'system',
				text: 'Your Mystical mastery is already at the cap.'
			});
		}
		return { id: this.id, events };
	}
};

const thievingHeistEvent: ForestEvent = {
	id: 'class.thieving.heist',
	weight: 4,
	gate: (s) => s.player.className === 'Thieving',
	apply(rng, state) {
		state.quest.classChains.Thieving.heistsDone += 1;
		state.quest.classChains.Thieving.stage = Math.max(
			state.quest.classChains.Thieving.stage,
			Math.floor(state.quest.classChains.Thieving.heistsDone / 3)
		);
		const gold = rng.int(10, 25) * state.player.level;
		state.player.gold += gold;
		const gained = grantClassSkillPoint(state, 'Thieving');
		const events: CombatEvent[] = [
			{
				kind: 'flavor',
				text: 'You dust a careless caravan-master of his coin-purse before he notices you exist.'
			},
			{ kind: 'reward', text: `You pocket ${gold} gold.` }
		];
		if (gained) {
			events.push({ kind: 'reward', text: 'You gain a Thieving skill point.' });
		} else {
			events.push({
				kind: 'system',
				text: 'Your Thieving mastery is already at the cap.'
			});
		}
		return { id: this.id, events };
	}
};

/* -------------------------------------------------------------------------- */
/*                       Mate's-Revenge plot-point drops                      */
/* -------------------------------------------------------------------------- */

const widowsLamentEvent: ForestEvent = {
	id: 'plot.widows-lament',
	// Tuned down from 30: with three plot drops eligible at once the
	// post-dragon chain finished in 3-5 forest searches, drowning out the
	// rest of the catalog. ~6 keeps the chain moving while giving the
	// regular event roster room to breathe.
	weight: 6,
	gate: (s) =>
		s.quest.redDragonDefeated &&
		hasPlotPoint(s, 'burned-letter') &&
		!hasPlotPoint(s, 'widows-lament'),
	apply(_rng, state) {
		acquirePlotPoint(state, 'widows-lament');
		const def = PLOT_POINTS_BY_ID['widows-lament'];
		return {
			id: this.id,
			events: [
				{ kind: 'flavor', text: def.description },
				{ kind: 'reward', text: `New plot point: ${def.name}` }
			]
		};
	}
};

const sageInHollowEvent: ForestEvent = {
	id: 'plot.sage-in-hollow',
	weight: 6,
	gate: (s) => hasPlotPoint(s, 'widows-lament') && !hasPlotPoint(s, 'sage-in-hollow'),
	apply(_rng, state) {
		acquirePlotPoint(state, 'sage-in-hollow');
		const def = PLOT_POINTS_BY_ID['sage-in-hollow'];
		return {
			id: this.id,
			events: [
				{ kind: 'flavor', text: def.description },
				{ kind: 'reward', text: `New plot point: ${def.name}` }
			]
		};
	}
};

const emberScaleEvent: ForestEvent = {
	id: 'plot.ember-scale',
	weight: 6,
	gate: (s) => hasPlotPoint(s, 'sage-in-hollow') && !hasPlotPoint(s, 'ember-scale'),
	apply(_rng, state) {
		acquirePlotPoint(state, 'ember-scale');
		const def = PLOT_POINTS_BY_ID['ember-scale'];
		return {
			id: this.id,
			events: [
				{ kind: 'flavor', text: def.description },
				{ kind: 'reward', text: `New plot point: ${def.name}` }
			]
		};
	}
};

/* -------------------------------------------------------------------------- */
/*                                 The picker                                 */
/* -------------------------------------------------------------------------- */

const FOREST_EVENTS: readonly ForestEvent[] = [
	treasureEvent,
	oldManEvent,
	oldHagEvent,
	fairiesEvent,
	oliviaEvent,
	maidenInDistressEvent,
	manInDistressEvent,
	deathKnightTrialEvent,
	mysticalTomeEvent,
	thievingHeistEvent,
	widowsLamentEvent,
	sageInHollowEvent,
	emberScaleEvent
];

/**
 * Pick the highest-priority eligible event, weighted by its declared
 * weight. Returns `undefined` only if every event was gated out, which is
 * impossible with the current catalog (every gender/class has at least one).
 */
export function rollForestEvent(rng: Rng, state: GameState): EventOutcome {
	const eligible = FOREST_EVENTS.filter((e) => !e.gate || e.gate(state));
	const total = eligible.reduce((sum, e) => sum + e.weight, 0);
	const roll = rng.int(0, total - 1);
	let acc = 0;
	for (const e of eligible) {
		acc += e.weight;
		if (roll < acc) return e.apply(rng, state);
	}
	// Fallback (numeric rounding): take the last eligible event.
	return eligible[eligible.length - 1]!.apply(rng, state);
}

/** For tests / debug: enumerate the catalog. */
export const FOREST_EVENT_IDS = FOREST_EVENTS.map((e) => e.id);
