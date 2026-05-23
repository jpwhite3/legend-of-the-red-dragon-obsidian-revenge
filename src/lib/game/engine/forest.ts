/**
 * Forest reducer. The "search the forest" action is the heartbeat of LORD —
 * each search consumes one daily turn and either fires an event (15% chance,
 * Phase 7 expands these) or rolls an encounter against a level-appropriate
 * creature.
 *
 * Pure, deterministic given an Rng. The store wraps this with autosave.
 */
import { creaturesForLevel, creaturesInLevelRange, type Creature } from '$lib/content';
import {
	FLAWLESS_REFUND_CAP_PER_DAY,
	FOREST_DEATH_XP_PENALTY,
	FOREST_EVENT_CHANCE
} from '../constants';
import { applySurpriseAttack, rollSurprise, type CombatEvent } from './combat';
import { rollForestEvent } from './events';
import type { Rng } from '../rng';
import type { CombatEnemy, GameState } from '../schema';

export type ForestSearchOutcome =
	| { kind: 'no-turns' }
	| { kind: 'event'; eventId: string; events: CombatEvent[] }
	| {
			kind: 'encounter';
			enemy: CombatEnemy;
			surprise: boolean;
			events: CombatEvent[];
			/**
			 * Populated when the surprise round resolves the fight on the spot
			 * (typically a one-shot kill). The UI uses this to render the
			 * structured defeat panel without re-reading combat state.
			 */
			defeat?: DefeatPenalty;
	  };

/**
 * Step the world by one forest search. Decrements `daily.turns`, may fire an
 * event (currently a stub — Phase 7 wires the full event catalog), or selects
 * a creature in the level window and starts a fight (writing to
 * `state.world.combat`).
 *
 * Surprise rounds are auto-applied: if the surprise check succeeds, the
 * enemy lands one free hit before the player has any input. The result is
 * encoded in the events list and may immediately resolve the fight if the
 * player is one-shotted.
 */
export function searchForest(rng: Rng, state: GameState): ForestSearchOutcome {
	if (state.daily.turns <= 0) return { kind: 'no-turns' };
	if (state.world.combat) {
		throw new Error('searchForest called while already in combat');
	}
	if (!state.player.alive) {
		throw new Error('searchForest called for a dead player');
	}

	state.daily.turns -= 1;

	if (rng.next() < FOREST_EVENT_CHANCE) {
		const outcome = rollForestEvent(rng, state);
		return {
			kind: 'event',
			eventId: outcome.id,
			events: outcome.events
		};
	}

	const creature = pickCreature(rng, state.player.level);
	if (!creature) {
		// Doppelganger fallback — same as LotGD when no row matches the level
		// query. Never triggers for our shipped tables but kept for safety.
		const enemy = makeDoppelganger(state);
		return startEncounter(rng, state, enemy);
	}

	const enemy = creatureToEnemy(creature);
	return startEncounter(rng, state, enemy);
}

/** Map a content-table creature into a fresh combat enemy snapshot. */
export function creatureToEnemy(creature: Creature): CombatEnemy {
	return {
		name: creature.name,
		level: creature.level,
		weapon: creature.weapon,
		hp: creature.hp,
		maxHp: creature.hp,
		attack: creature.attack,
		defense: creature.defense,
		gold: creature.gold,
		xp: creature.xp,
		winText: creature.winText,
		loseText: creature.loseText
	};
}

function makeDoppelganger(state: GameState): CombatEnemy {
	const p = state.player;
	return {
		name: `An evil doppelganger of ${p.name}`,
		level: p.level,
		weapon: p.weaponName,
		hp: p.maxHp,
		maxHp: p.maxHp,
		attack: p.attack,
		defense: p.defense,
		gold: 0,
		xp: Math.round(p.xp / 10),
		winText: `Your double smiles grimly. "Well fought," ${p.name}.`,
		loseText: `Your double laughs as your blood pools beside you.`
	};
}

function pickCreature(rng: Rng, level: number): Creature | undefined {
	const exact = creaturesForLevel(level, 'forest');
	if (exact.length > 0) return rng.pick(exact);
	// Widen the window if no exact match (very low or capped level).
	const window = creaturesInLevelRange(Math.max(1, level - 1), level + 1, 'forest');
	if (window.length === 0) return undefined;
	return rng.pick(window);
}

function startEncounter(rng: Rng, state: GameState, enemy: CombatEnemy): ForestSearchOutcome {
	const surprise = rollSurprise(rng);
	state.world.combat = {
		context: 'forest',
		enemy,
		playerTookDamage: false,
		surprised: surprise,
		resolved: null
	};
	state.daily.forestFights += 1;

	const events: CombatEvent[] = [
		{
			kind: 'system',
			text: `You have encountered ${enemy.name}, who lunges at you with ${enemy.weapon}!`
		}
	];

	let defeat: DefeatPenalty | undefined;
	if (surprise) {
		events.push({
			kind: 'danger',
			text: `${enemy.name} surprises you and gets the first attack!`
		});
		const surpriseRound = applySurpriseAttack(rng, state);
		events.push(...surpriseRound.events);
		if (surpriseRound.resolved === 'defeat') {
			defeat = handleDefeat(state);
		}
	} else {
		events.push({
			kind: 'flavor',
			text: 'Your skill grants you the first attack!'
		});
	}

	return { kind: 'encounter', enemy, surprise, events, defeat };
}

/* -------------------------------------------------------------------------- */
/*                            Victory / defeat                                */
/* -------------------------------------------------------------------------- */

export type VictoryReward = {
	gold: number;
	xp: number;
	gem: boolean;
	flawlessExtraTurn: boolean;
};

/**
 * Apply forest victory rewards. Mirrors `lib/forestoutcomes.php#forestvictory`
 * for the single-enemy case (which is all Phase 4 supports).
 */
export function handleVictory(rng: Rng, state: GameState): VictoryReward {
	const combat = state.world.combat;
	if (!combat) throw new Error('handleVictory called outside of combat');

	const enemy = combat.enemy;
	const goldRoll = rng.int(0, enemy.gold);
	const xpRoll = enemy.xp;

	state.player.gold += goldRoll;
	state.player.xp += xpRoll;

	// 1-in-25 chance of a gem drop while sub-cap. LotGD: `getsetting("forestgemchance", 25)`.
	const gem = state.player.level < 15 && rng.int(1, 25) === 1;
	if (gem) state.player.gems += 1;

	// Flawless = no damage taken. Refunds a turn ONLY when:
	//   - the fight came from the forest pool (cavern/master/dragon don't pay turns back)
	//   - the enemy was STRICTLY higher level than the player (the original game
	//     used `>=`, but our creature picker almost always returns an exact-level
	//     match, so `>=` made every clean win refund and the loop never ended)
	//   - the player has not already exhausted their per-day refund cap.
	const flawless = !combat.playerTookDamage;
	const flawlessExtraTurn =
		flawless &&
		combat.context === 'forest' &&
		enemy.level > state.player.level &&
		state.daily.flawlessRefunds < FLAWLESS_REFUND_CAP_PER_DAY;
	if (flawlessExtraTurn) {
		state.daily.turns += 1;
		state.daily.flawlessRefunds += 1;
	}

	// LotGD's "dying breath" mushroom revive — if the player won but is at
	// 0 HP from a riposte/death-blow, restore them to 1 HP.
	if (state.player.hp <= 0) state.player.hp = 1;

	combat.resolved = 'victory';
	return { gold: goldRoll, xp: xpRoll, gem, flawlessExtraTurn };
}

export type DefeatPenalty = {
	xpLost: number;
	goldLost: number;
};

/**
 * Apply forest defeat penalty. Mirrors `lib/forestoutcomes.php#forestdefeat`.
 * Player loses 10% of XP and ALL carried gold; bank is untouched. Player is
 * marked dead and will revive on next day.
 */
export function handleDefeat(state: GameState): DefeatPenalty {
	const xpLost = Math.round(state.player.xp * FOREST_DEATH_XP_PENALTY);
	const goldLost = state.player.gold;

	state.player.xp = state.player.xp - xpLost;
	state.player.gold = 0;
	state.player.hp = 0;
	state.player.alive = false;

	if (state.world.combat) state.world.combat.resolved = 'defeat';
	return { xpLost, goldLost };
}

/** Clear combat state after the player acknowledges victory or defeat. */
export function dismissCombat(state: GameState): void {
	state.world.combat = null;
}
