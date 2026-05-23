/**
 * Phase 9 — the Obsidian Dragon ("The Mate's Revenge").
 *
 * The dragon's mate. Locked behind:
 *   1. Red Dragon defeated at least once.
 *   2. Every Mate's-Revenge plot point acquired (`isObsidianReady`).
 *
 * Combat rules:
 *   - No flee. She cuts off retreat with her wing.
 *   - One attempt per game-day (`daily.obsidianFightUsed`).
 *   - No DK scaling: the plot gate IS the difficulty curve.
 *   - Victory: +OBSIDIAN_DRAGON_CHARM_REWARD charm, sets
 *     `quest.obsidianDefeated = true`, picks an ending, and writes a HoF
 *     entry. The warrior is NOT reset — they continue to walk the world
 *     with the title "...Slayer of the Mate" until they die naturally or
 *     start a new file.
 *   - Defeat: identical to Red-Dragon defeat — lose all carried gold,
 *     drop to 0 HP, alive=false. Dawn revives.
 */
import { OBSIDIAN_DRAGON_CHARM_REWARD, OBSIDIAN_DRAGON_STATS } from '../constants';
import type { Rng } from '../rng';
import type { CombatEnemy, GameState } from '../schema';
import { clearAllBuffs } from './buffs';
import { isObsidianReady, pickEnding, type EndingId } from './quest';

/* -------------------------------------------------------------------------- */
/*                                    Gate                                    */
/* -------------------------------------------------------------------------- */

export type ObsidianGate =
	| { ok: true }
	| {
			ok: false;
			reason:
				| 'red-dragon-required'
				| 'plot-incomplete'
				| 'used-today'
				| 'in-combat'
				| 'dead'
				| 'already-won';
	  };

/** Read-only check: can the player walk into her lair right now? */
export function canChallengeObsidian(state: GameState): ObsidianGate {
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (state.world.combat) return { ok: false, reason: 'in-combat' };
	if (state.quest.obsidianDefeated) return { ok: false, reason: 'already-won' };
	if (!state.quest.redDragonDefeated) return { ok: false, reason: 'red-dragon-required' };
	if (!isObsidianReady(state)) return { ok: false, reason: 'plot-incomplete' };
	if (state.daily.obsidianFightUsed) return { ok: false, reason: 'used-today' };
	return { ok: true };
}

/* -------------------------------------------------------------------------- */
/*                                  Enemy                                     */
/* -------------------------------------------------------------------------- */

export function makeObsidianEnemy(_rng: Rng, _state: GameState): CombatEnemy {
	const { hp, attack, defense } = OBSIDIAN_DRAGON_STATS;
	return {
		name: 'The Obsidian Dragon',
		level: 22,
		weapon: 'Black Glass Talons',
		hp,
		maxHp: hp,
		attack,
		defense,
		gold: 0,
		xp: 0,
		winText:
			'The Obsidian Dragon shudders, her starless eyes dimming. As she falls, the cliff weeps black glass and the old wrong is undone.',
		loseText:
			'Her tail breaks the sky in half. The last thing you see is your reflection in obsidian.'
	};
}

/* -------------------------------------------------------------------------- */
/*                              Start the fight                                */
/* -------------------------------------------------------------------------- */

export type ObsidianFightStart = { ok: true } | { ok: false; gate: ObsidianGate };

export function startObsidianFight(rng: Rng, state: GameState): ObsidianFightStart {
	const gate = canChallengeObsidian(state);
	if (!gate.ok) return { ok: false, gate };
	state.daily.obsidianFightUsed = true;
	state.world.combat = {
		context: 'obsidian',
		enemy: makeObsidianEnemy(rng, state),
		playerTookDamage: false,
		surprised: false,
		resolved: null
	};
	return { ok: true };
}

/* -------------------------------------------------------------------------- */
/*                                  Victory                                   */
/* -------------------------------------------------------------------------- */

export type ObsidianVictoryReward = {
	flawless: boolean;
	charmDelta: number;
	endingId: EndingId;
};

/** Resolve the Obsidian Dragon victory. Picks an ending and stamps the quest flag. */
export function handleObsidianVictory(state: GameState): ObsidianVictoryReward {
	const combat = state.world.combat;
	if (!combat || combat.context !== 'obsidian') {
		throw new Error('handleObsidianVictory called outside an obsidian fight');
	}
	const flawless = !combat.playerTookDamage;

	clearAllBuffs(state);
	state.player.charm += OBSIDIAN_DRAGON_CHARM_REWARD;
	state.quest.obsidianDefeated = true;
	state.player.hp = state.player.maxHp;
	state.player.alive = true;
	const endingId = pickEnding(state);

	combat.resolved = 'victory';

	return {
		flawless,
		charmDelta: OBSIDIAN_DRAGON_CHARM_REWARD,
		endingId
	};
}

/* -------------------------------------------------------------------------- */
/*                                  Defeat                                    */
/* -------------------------------------------------------------------------- */

export type ObsidianDefeatPenalty = {
	goldLost: number;
};

export function handleObsidianDefeat(state: GameState): ObsidianDefeatPenalty {
	const combat = state.world.combat;
	if (!combat || combat.context !== 'obsidian') {
		throw new Error('handleObsidianDefeat called outside an obsidian fight');
	}
	const goldLost = state.player.gold;
	state.player.gold = 0;
	state.player.hp = 0;
	state.player.alive = false;
	combat.resolved = 'defeat';
	return { goldLost };
}
