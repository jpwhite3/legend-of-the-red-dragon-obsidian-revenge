/**
 * Phase 8 — the Red Dragon endgame.
 *
 * Faithful port of `reference/legend-of-the-green-dragon/dragon.php`:
 *
 *   - Locked combat: no flee. The tail blocks the only exit.
 *   - DK-scaled stats: 75% of (banked-HP + dragon-point pool). Dragon
 *     points themselves arrive in Phase 9 (post-victory pick screen);
 *     today only the banked-HP contribution is non-zero, but the formula
 *     is preserved.
 *   - Victory: +5 charm, gain a new title (titleForKills bumps), gold
 *     reset to 50 + 50 * dragonKills (capped at 300, overflow becomes
 *     gems capped at 10), maxHp baseline restored, level/xp reset to 1/0,
 *     gear stripped to Fists / T-Shirt, alive=true. Bank balance is
 *     preserved so the player keeps their savings between years.
 *   - Defeat: hp=0, alive=false, ALL carried gold lost (bank safe).
 *     Standard newday revives them.
 *   - One attempt per game-day (`daily.dragonFightUsed`).
 */
import { titleForKills } from '$lib/content';
import { acquirePlotPoint } from './quest';
import {
	RED_DRAGON_CHARM_REWARD,
	RED_DRAGON_DK_SCALE,
	RED_DRAGON_FLAWLESS_GOLD_BONUS,
	RED_DRAGON_GEM_CAP,
	RED_DRAGON_GOLD_CAP,
	RED_DRAGON_GOLD_PER_KILL,
	RED_DRAGON_LEVEL_GATE,
	RED_DRAGON_STATS,
	STARTING_PLAYER
} from '../constants';
import type { Rng } from '../rng';
import type { CombatEnemy, GameState } from '../schema';
import { clearAllBuffs } from './buffs';

/* -------------------------------------------------------------------------- */
/*                                    Gate                                    */
/* -------------------------------------------------------------------------- */

export type DragonGate =
	| { ok: true }
	| {
			ok: false;
			reason: 'not-ready' | 'used-today' | 'in-combat' | 'dead';
			levelsShort?: number;
	  };

/** Read-only check: can the player walk to the cave mouth right now? */
export function canChallengeDragon(state: GameState): DragonGate {
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (state.world.combat) return { ok: false, reason: 'in-combat' };
	if (state.player.level < RED_DRAGON_LEVEL_GATE) {
		return {
			ok: false,
			reason: 'not-ready',
			levelsShort: RED_DRAGON_LEVEL_GATE - state.player.level
		};
	}
	if (state.daily.dragonFightUsed) return { ok: false, reason: 'used-today' };
	return { ok: true };
}

/* -------------------------------------------------------------------------- */
/*                                 Scaling                                    */
/* -------------------------------------------------------------------------- */

/**
 * The DK pool. We gate the dragon at `MAX_LEVEL + 1` (=16) so the
 * baseline maxHp for a fresh-cap warrior is 160 (10 starting + 15×10
 * level-ups). LotGD's formula uses 150 because it gates at level 15;
 * we shift by 10 so a no-banked-HP warrior gets a pool of 0. Phase 9's
 * dragon-point pick screen will land atk/de contributions on top.
 */
export function dragonScalingPool(state: GameState): number {
	const baseline = (RED_DRAGON_LEVEL_GATE - 1) * 10 + 10; // = 160 with current constants
	const banked = Math.floor((state.player.maxHp - baseline) / 5);
	return Math.max(0, Math.round(banked * RED_DRAGON_DK_SCALE));
}

/** Roll a Red Dragon enemy with atk/def/hp flux applied. */
export function scaledDragonEnemy(rng: Rng, state: GameState): CombatEnemy {
	const pool = dragonScalingPool(state);
	let atkflux = 0;
	let defflux = 0;
	let hpflux = 0;
	if (pool > 0) {
		atkflux = rng.int(0, pool);
		defflux = rng.int(0, pool - atkflux);
		hpflux = (pool - atkflux - defflux) * 5;
	}
	const hp = RED_DRAGON_STATS.hp + hpflux;
	return {
		name: 'The Red Dragon',
		level: 18,
		weapon: 'Great Flaming Maw',
		hp,
		maxHp: hp,
		attack: RED_DRAGON_STATS.attack + atkflux,
		defense: RED_DRAGON_STATS.defense + defflux,
		gold: 0,
		xp: 0,
		winText: 'With a deafening roar the Red Dragon collapses, the ground shaking with its fall.',
		loseText: 'The Red Dragon laughs as it crushes you beneath an obsidian claw.'
	};
}

/* -------------------------------------------------------------------------- */
/*                              Start the fight                                */
/* -------------------------------------------------------------------------- */

export type DragonFightStart = { ok: true } | { ok: false; gate: DragonGate };

/**
 * Begin the dragon fight. Mutates `state.world.combat` and burns the
 * daily quota. The dragon does NOT heal you first (LORD-canon: you go in
 * however bloodied you arrive).
 */
export function startDragonFight(rng: Rng, state: GameState): DragonFightStart {
	const gate = canChallengeDragon(state);
	if (!gate.ok) return { ok: false, gate };
	state.daily.dragonFightUsed = true;
	state.world.combat = {
		context: 'dragon',
		enemy: scaledDragonEnemy(rng, state),
		playerTookDamage: false,
		surprised: false,
		resolved: null
	};
	return { ok: true };
}

/* -------------------------------------------------------------------------- */
/*                          Victory: dragon kill cycle                        */
/* -------------------------------------------------------------------------- */

export type DragonVictoryReward = {
	flawless: boolean;
	dragonKills: number;
	charmDelta: number;
	goldRestart: number;
	gemBonus: number;
	newTitleMasculine: string;
	newTitleFeminine: string;
};

/**
 * Apply the dragon-kill rewards and reset the warrior for "next year."
 *
 *   - dragonKills += 1
 *   - charm += RED_DRAGON_CHARM_REWARD
 *   - gold restart = clamp(50 + 50 * dragonKills, _, 300); excess -> gems (cap 10)
 *   - +flawless bonus: 150 gold + 1 gem
 *   - level/xp reset to starting; attack/defense/maxHp reset to STARTING_PLAYER
 *   - gear stripped to Fists / T-Shirt
 *   - bank PRESERVED (LORD savings survive death and rebirth)
 *   - all per-day flags & buffs cleared
 *   - alive=true, hp=maxHp
 *
 * The store / route reads `flawless` from the live combat state before
 * calling this, since `combat.playerTookDamage` is the only source.
 */
export function handleDragonVictory(state: GameState): DragonVictoryReward {
	const combat = state.world.combat;
	if (!combat || combat.context !== 'dragon') {
		throw new Error('handleDragonVictory called outside a dragon fight');
	}
	const flawless = !combat.playerTookDamage;

	clearAllBuffs(state);
	const newKills = state.player.dragonKills + 1;
	const newTitle = titleForKills(newKills);

	// Gold + gem restart payout.
	const gross = STARTING_PLAYER.gold + RED_DRAGON_GOLD_PER_KILL * newKills;
	let goldRestart: number;
	let gemBonus: number;
	if (gross > RED_DRAGON_GOLD_CAP) {
		goldRestart = RED_DRAGON_GOLD_CAP;
		const overflow = newKills - RED_DRAGON_GOLD_CAP / RED_DRAGON_GOLD_PER_KILL - 1;
		gemBonus = Math.max(0, Math.min(RED_DRAGON_GEM_CAP, overflow));
	} else {
		goldRestart = gross;
		gemBonus = 0;
	}
	if (flawless) {
		goldRestart += RED_DRAGON_FLAWLESS_GOLD_BONUS;
		gemBonus += 1;
	}

	// Reset the warrior.
	state.player.dragonKills = newKills;
	state.player.charm += RED_DRAGON_CHARM_REWARD;
	state.player.level = STARTING_PLAYER.level;
	state.player.xp = STARTING_PLAYER.xp;
	state.player.attack = STARTING_PLAYER.attack;
	state.player.defense = STARTING_PLAYER.defense;
	state.player.maxHp = STARTING_PLAYER.maxHp;
	state.player.hp = STARTING_PLAYER.hp;
	state.player.weaponTier = STARTING_PLAYER.weaponTier;
	state.player.armorTier = STARTING_PLAYER.armorTier;
	state.player.weaponName = STARTING_PLAYER.weaponName;
	state.player.armorName = STARTING_PLAYER.armorName;
	state.player.gold = goldRestart;
	state.player.gems += gemBonus;
	// bank: preserved
	state.player.skillPoints = { 'Death Knight': 0, Mystical: 0, Thieving: 0 };
	state.player.skillUsesToday = { 'Death Knight': 0, Mystical: 0, Thieving: 0 };
	state.player.alive = true;

	// Daily counters reset (we treat the dragon kill as "ushering in a new day").
	state.daily.dragonFightUsed = true;
	state.daily.masterFightUsed = false;

	// Quest flags
	const wasFirstKill = !state.quest.redDragonDefeated;
	state.quest.redDragonDefeated = true;
	if (wasFirstKill) {
		// First-kill: pluck the burned letter out of the hoard. Subsequent
		// kills don't re-drop it; the plot point persists across DKs.
		acquirePlotPoint(state, 'burned-letter');
	}

	combat.resolved = 'victory';

	return {
		flawless,
		dragonKills: newKills,
		charmDelta: RED_DRAGON_CHARM_REWARD,
		goldRestart,
		gemBonus,
		newTitleMasculine: newTitle.masculine,
		newTitleFeminine: newTitle.feminine
	};
}

/* -------------------------------------------------------------------------- */
/*                              Dragon defeat                                 */
/* -------------------------------------------------------------------------- */

export type DragonDefeatPenalty = {
	goldLost: number;
};

/**
 * The dragon kills you. Lose all carried gold (bank survives). Marked
 * dead until newday — same convention as forest death so all our existing
 * graveyard / revive flow handles it.
 */
export function handleDragonDefeat(state: GameState): DragonDefeatPenalty {
	const combat = state.world.combat;
	if (!combat || combat.context !== 'dragon') {
		throw new Error('handleDragonDefeat called outside a dragon fight');
	}
	const goldLost = state.player.gold;
	state.player.gold = 0;
	state.player.hp = 0;
	state.player.alive = false;
	combat.resolved = 'defeat';
	return { goldLost };
}
