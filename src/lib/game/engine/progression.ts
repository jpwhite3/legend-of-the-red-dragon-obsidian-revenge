/**
 * Phase 6 — training & progression.
 *
 * Pure reducers for master fights and level-ups. Faithful port of
 * `reference/legend-of-the-green-dragon/train.php` plus
 * `lib/forest.php#forestmaster`. Key invariants:
 *
 *   - One master fight per game-day (`daily.masterFightUsed`).
 *   - The master heals you to full before the bell rings (LotGD: "your
 *     master, being a fair person, gives you a healing potion").
 *   - No flee, no class-skill specials (we'll suspend buffs in Phase 7).
 *   - Victory levels you up: +1 lvl, +10 maxHP, +1 atk, +1 def, full heal,
 *     +1 skill point in your active class (capped at 40). XP keeps rolling
 *     past the requirement so over-grinders don't lose progress.
 *   - Defeat = humiliation only. No XP loss, no gold loss, no death. HP
 *     clamped to 1 ("you slink out to boisterous guffaws").
 *   - Master stats scale by the LotGD DK pool: in v1 (no dragon kills yet)
 *     this only adds a small flux from any banked HP picks. The formula is
 *     written so Phase 8's Red-Dragon flow lights it up automatically.
 */
import { masterForLevel, titleForKills, type Master, type Title } from '$lib/content';
import {
	dkScaledXp,
	MAX_LEVEL,
	MASTER_REWARD,
	SKILL_POINT_CAP,
	type ClassName
} from '../constants';
import type { Rng } from '../rng';
import type { CombatEnemy, GameState } from '../schema';

/* -------------------------------------------------------------------------- */
/*                                 XP curve                                   */
/* -------------------------------------------------------------------------- */

/**
 * XP threshold the player needs to challenge their current master. For
 * level > MAX_LEVEL the player has no master left — the next test is the
 * Red Dragon, and `xpRequiredFor` returns +Infinity so consumers never
 * accidentally show a target.
 */
export function xpRequiredFor(state: GameState): number {
	if (state.player.level > MAX_LEVEL) return Number.POSITIVE_INFINITY;
	return dkScaledXp(state.player.level, state.player.dragonKills);
}

/** True when the player has accumulated enough XP to face their master. */
export function isReadyForLevelUp(state: GameState): boolean {
	if (state.player.level > MAX_LEVEL) return false;
	return state.player.xp >= xpRequiredFor(state);
}

/* -------------------------------------------------------------------------- */
/*                                  Titles                                    */
/* -------------------------------------------------------------------------- */

/** Returns the player's current honorific, gendered. */
export function currentTitle(state: GameState): { title: Title; rendered: string } {
	const title = titleForKills(state.player.dragonKills);
	const rendered = state.player.gender === 'Female' ? title.feminine : title.masculine;
	return { title, rendered };
}

/* -------------------------------------------------------------------------- */
/*                              Master scaling                                */
/* -------------------------------------------------------------------------- */

/**
 * The LotGD "dragon-kill modification pool." For Phase 6 (no dragon kills
 * yet) the result is approximately 0; the formula is preserved so future
 * dragon-rebirth phases scale masters automatically.
 *
 * Source: `train.php` lines 86-92.
 */
export function masterScalingPool(state: GameState): number {
	const p = state.player;
	let pool = 0;
	// HP picks contribute (each +5 maxHP from a dragon kill = +1 to the pool).
	pool += Math.floor((p.maxHp - p.level * 10) / 5);
	return Math.max(0, Math.round(pool * 0.33));
}

/**
 * Roll a master enemy with LotGD's atk/def/hp flux applied.
 *
 *   atkflux = e_rand(0, dk),     capped at floor(dk * 0.25)
 *   defflux = e_rand(0, dk - atkflux), capped at floor(dk * 0.25)
 *   hpflux  = (dk - atkflux - defflux) * 5
 */
export function scaledMasterEnemy(rng: Rng, master: Master, state: GameState): CombatEnemy {
	const dk = masterScalingPool(state);
	let atkflux = 0;
	let defflux = 0;
	let hpflux = 0;
	if (dk > 0) {
		const cap = Math.round(dk * 0.25);
		atkflux = Math.min(rng.int(0, dk), cap);
		defflux = Math.min(rng.int(0, dk - atkflux), cap);
		hpflux = (dk - atkflux - defflux) * 5;
	}
	const hp = master.hp + hpflux;
	return {
		name: master.name,
		level: master.level,
		weapon: master.weapon,
		hp,
		maxHp: hp,
		attack: master.attack + atkflux,
		defense: master.defense + defflux,
		gold: 0,
		xp: 0,
		winText: master.winText,
		loseText: master.loseText
	};
}

/* -------------------------------------------------------------------------- */
/*                              Challenge gate                                */
/* -------------------------------------------------------------------------- */

export type ChallengeGate =
	| { ok: true; master: Master; xpRequired: number }
	| {
			ok: false;
			reason: 'no-master' | 'cap-reached' | 'not-enough-xp' | 'used-today' | 'dead' | 'in-combat';
			xpRequired?: number;
			xpShort?: number;
	  };

/** Read-only check: can the player walk up and challenge their master right now? */
export function canChallengeMaster(state: GameState): ChallengeGate {
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (state.world.combat) return { ok: false, reason: 'in-combat' };
	if (state.player.level > MAX_LEVEL) return { ok: false, reason: 'cap-reached' };
	const master = masterForLevel(state.player.level);
	if (!master) return { ok: false, reason: 'no-master' };
	if (state.daily.masterFightUsed) return { ok: false, reason: 'used-today' };
	const xpRequired = xpRequiredFor(state);
	if (state.player.xp < xpRequired) {
		return {
			ok: false,
			reason: 'not-enough-xp',
			xpRequired,
			xpShort: xpRequired - state.player.xp
		};
	}
	return { ok: true, master, xpRequired };
}

/* -------------------------------------------------------------------------- */
/*                            Start a master fight                             */
/* -------------------------------------------------------------------------- */

/**
 * Begin a training fight. Mutates `state.world.combat`. The master heals
 * the player to full before the first swing (canonical LotGD behaviour).
 * Surprise rounds and flee are disabled — the store enforces that on the
 * UI side based on `combat.context === 'master'`.
 */
export function startMasterFight(
	rng: Rng,
	state: GameState
): { ok: true; master: Master } | { ok: false; gate: ChallengeGate } {
	const gate = canChallengeMaster(state);
	if (!gate.ok) return { ok: false, gate };

	state.player.hp = state.player.maxHp;
	state.daily.masterFightUsed = true;
	state.world.combat = {
		context: 'master',
		enemy: scaledMasterEnemy(rng, gate.master, state),
		playerTookDamage: false,
		surprised: false,
		resolved: null
	};
	return { ok: true, master: gate.master };
}

/* -------------------------------------------------------------------------- */
/*                                 Level-up                                   */
/* -------------------------------------------------------------------------- */

export type LevelUpReward = {
	newLevel: number;
	maxHpDelta: number;
	attackDelta: number;
	defenseDelta: number;
	classSkillName: ClassName;
	classSkillDelta: number;
	classSkillCapped: boolean;
};

/**
 * Award a level. Standalone reducer so other systems (gear gifts,
 * super-user gains, the Mate's-Revenge climax) can also fire it.
 */
export function applyLevelUp(state: GameState): LevelUpReward {
	const className = state.player.className;
	state.player.level += 1;
	state.player.maxHp += MASTER_REWARD.maxHpDelta;
	state.player.hp = state.player.maxHp;
	state.player.attack += MASTER_REWARD.attackDelta;
	state.player.defense += MASTER_REWARD.defenseDelta;

	const before = state.player.skillPoints[className];
	const after = Math.min(SKILL_POINT_CAP, before + MASTER_REWARD.skillPointDelta);
	state.player.skillPoints[className] = after;
	const classSkillDelta = after - before;

	return {
		newLevel: state.player.level,
		maxHpDelta: MASTER_REWARD.maxHpDelta,
		attackDelta: MASTER_REWARD.attackDelta,
		defenseDelta: MASTER_REWARD.defenseDelta,
		classSkillName: className,
		classSkillDelta,
		classSkillCapped: after === SKILL_POINT_CAP
	};
}

/* -------------------------------------------------------------------------- */
/*                          Master fight resolution                            */
/* -------------------------------------------------------------------------- */

export type MasterVictory = {
	masterName: string;
	levelUp: LevelUpReward;
};

/** Apply rewards after a winning master fight. Caller dismisses combat. */
export function handleMasterVictory(state: GameState): MasterVictory {
	const combat = state.world.combat;
	if (!combat || combat.context !== 'master') {
		throw new Error('handleMasterVictory called outside a master fight');
	}
	const masterName = combat.enemy.name;
	const levelUp = applyLevelUp(state);
	combat.resolved = 'victory';
	return { masterName, levelUp };
}

export type MasterDefeat = {
	masterName: string;
};

/**
 * Apply consequences of losing a master fight. Per LotGD train.php this
 * is humiliation-only: no XP loss, no gold loss, the player just slinks
 * out. We clamp HP to 1 so the next round of play doesn't immediately
 * graveyard them and we keep `alive=true`.
 */
export function handleMasterDefeat(state: GameState): MasterDefeat {
	const combat = state.world.combat;
	if (!combat || combat.context !== 'master') {
		throw new Error('handleMasterDefeat called outside a master fight');
	}
	const masterName = combat.enemy.name;
	state.player.hp = Math.max(1, state.player.hp);
	state.player.alive = true;
	combat.resolved = 'defeat';
	return { masterName };
}
