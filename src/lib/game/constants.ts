/**
 * Hardcoded gameplay numbers ported from Legend of the Green Dragon.
 *
 * These are the source-of-truth values that drive combat, economy, training,
 * and daily caps. Anything that the original game leaves up to a server
 * configuration knob is fixed here at LotGD's defaults so saves stay portable
 * across builds.
 */

// ---------- Levels & XP ----------

/** Number of warrior levels (master-trainable). After level MAX, you challenge Turgon then the Dragon. */
export const MAX_LEVEL = 15;

/**
 * XP required to advance from level N to N+1, indexed by [N - 1].
 *
 * E.g. XP_TABLE[0] (=100) is what you need at level 1 to reach level 2.
 * XP_TABLE[14] (=43_930) is what you need at level 15 to challenge Turgon.
 *
 * Source: Legend-of-the-Green-Dragon-master/lib/installer/installer_sqlstatements.php
 */
export const XP_TABLE: readonly number[] = [
	100, 400, 1002, 1912, 3140, 4707, 6641, 7985, 11_795, 15_143, 19_121, 23_840, 29_437, 36_071,
	43_930
] as const;

/**
 * Dragon-Kill scaled XP target. Each subsequent dragon kill stretches the curve
 * by a flat per-level bonus. Used so veterans level slower across new years.
 *
 * Formula: XP_TABLE[lvl-1] + floor(dk/4 * lvl * 100)
 */
export function dkScaledXp(lvl: number, dk: number): number {
	if (lvl < 1 || lvl > MAX_LEVEL) {
		throw new RangeError(`Level ${lvl} outside [1, ${MAX_LEVEL}]`);
	}
	const base = XP_TABLE[lvl - 1]!;
	const bonus = Math.floor((dk / 4) * lvl * 100);
	return base + bonus;
}

// ---------- Economy: weapons & armor ----------

/**
 * Weapon shop tier prices in gold (1-indexed by tier; tier 0 is starting Fists).
 * Trade-in pays TRADE_IN_RATE * current tier price.
 */
export const WEAPON_PRICES: readonly number[] = [
	0, 48, 225, 585, 990, 1575, 2250, 2790, 3420, 4230, 5040, 5850, 6840, 8010, 9000, 10_350
] as const;

/** Armor shop tier prices in gold (1-indexed; tier 0 is starting T-Shirt). */
export const ARMOR_PRICES: readonly number[] = [
	0, 48, 225, 585, 990, 1575, 2250, 2790, 3420, 4230, 5040, 5850, 6840, 8010, 9000, 10_350
] as const;

/** Fraction of current price refunded when trading up at the shop. */
export const TRADE_IN_RATE = 0.75;

// ---------- Daily caps ----------

export const TURNS_PER_DAY = 10;
export const PVP_PER_DAY = 3;
export const GRAVE_FIGHTS_PER_DAY = 10;
/** Cavern (LORD Cavern IGM) daily fight quota, separate from the forest pool. */
export const CAVERN_TURNS_PER_DAY = 5;
/** Lowest level at which the cavern entrance opens. */
export const CAVERN_LEVEL_GATE = 5;
export const FOREST_EVENT_CHANCE = 0.15;
export const SURPRISE_ROUND_CHANCE = 0.5;
/** Forest only: 1/20 chance the attack pool is tripled (lucky strike). */
export const TRIPLE_CRIT_CHANCE = 0.05;
/**
 * Per-day cap on flawless-fight extra turns. The original LORD refunded a
 * turn on every flawless win — combined with our exact-level creature picker
 * that turned into a forever-grind loop, so we cap it at a small bonus.
 */
export const FLAWLESS_REFUND_CAP_PER_DAY = 3;

// ---------- Death & resurrection ----------

/** Fraction of XP lost on forest death. Banked gold is safe; carried gold is forfeit. */
export const FOREST_DEATH_XP_PENALTY = 0.1;

// ---------- Bank ----------

/** Bank interest is suppressed if today's turns remaining > this. */
export const BANK_INTEREST_TURN_GATE = 4;
/** Bank interest is suppressed if balance >= this. */
export const BANK_INTEREST_CAP = 100_000;
/** Inclusive bounds on the random integer-percent interest applied at new day. */
export const BANK_INTEREST_MIN_PCT = 1;
export const BANK_INTEREST_MAX_PCT = 10;
/** Surcharge taken when transferring gold via the bank. */
export const BANK_TRANSFER_FEE = 0.05;

// ---------- Master training ----------

/**
 * Per-level reward when beating your master (no flee, no special powers allowed).
 *
 * Note: `skillPointDelta` is +1 — matches the canonical Phase-1 spec and what
 * `applyLevelUp` actually applies. Earlier prototypes used +5; we landed on +1
 * to keep skill-points scarce against the SKILL_POINT_CAP.
 */
export const MASTER_REWARD = {
	maxHpDelta: 10,
	attackDelta: 1,
	defenseDelta: 1,
	skillPointDelta: 1
} as const;

// ---------- Endgame: the Red Dragon ----------

export const RED_DRAGON_STATS = {
	hp: 300,
	attack: 45,
	defense: 25
} as const;

/** DK scaling fraction applied to dragon stats per prior kill. */
export const RED_DRAGON_DK_SCALE = 0.75;
/** Charm awarded for slaying the dragon. */
export const RED_DRAGON_CHARM_REWARD = 5;
/** Carried-gold cap when restarting after a dragon kill. Excess converts to gems. */
export const RED_DRAGON_GOLD_CAP = 300;
/** Gem ceiling on the post-dragon restart conversion. */
export const RED_DRAGON_GEM_CAP = 10;
/** Bonus gold per dragon kill, granted at restart. */
export const RED_DRAGON_GOLD_PER_KILL = 50;
/** Bonus gold + 1 gem awarded for a flawless dragon victory. */
export const RED_DRAGON_FLAWLESS_GOLD_BONUS = 150;
/** Highest level that can challenge the Red Dragon (must equal MAX_LEVEL + 1). */
export const RED_DRAGON_LEVEL_GATE = MAX_LEVEL + 1;

// ---------- True endgame: the Obsidian Dragon (Mate's Revenge) ----------

/**
 * The Obsidian Dragon is the Red Dragon's mate. She is roughly twice the
 * Red Dragon's threat profile, has no DK scaling (the fight already gates
 * on completing the entire plot-point graph), and grants no carried-gold
 * restart — beating her writes a Hall-of-Fame epilogue and ends the run.
 */
export const OBSIDIAN_DRAGON_STATS = {
	hp: 600,
	attack: 60,
	defense: 35
} as const;

/** Charm awarded for slaying the Obsidian Dragon. */
export const OBSIDIAN_DRAGON_CHARM_REWARD = 25;

// ---------- Starting warrior ----------

export const STARTING_PLAYER = {
	hp: 10,
	maxHp: 10,
	attack: 1,
	defense: 1,
	gold: 50,
	bank: 0,
	gems: 0,
	level: 1,
	xp: 0,
	charm: 0,
	dragonKills: 0,
	weaponTier: 0,
	armorTier: 0,
	weaponName: 'Fists',
	armorName: 'T-Shirt'
} as const;

// ---------- Classes ----------

/** The three warrior classes; each caps at 40 skill points. */
export const CLASSES = ['Death Knight', 'Mystical', 'Thieving'] as const;
export type ClassName = (typeof CLASSES)[number];

export const SKILL_POINT_CAP = 40;

// ---------- Races (LORD canon) ----------

export const RACES = ['Human', 'Elf', 'Dwarf', 'Hobbit', 'Half-Orc', 'Lizard'] as const;
export type RaceName = (typeof RACES)[number];

export const GENDERS = ['Male', 'Female', 'Other'] as const;
export type Gender = (typeof GENDERS)[number];

// ---------- Inn / Healer / Gypsy formulas ----------

/** Cost in gold for an inn room (resets HP to max). */
export function innRoomCost(level: number): number {
	return Math.round(level * (10 + Math.log(level)));
}

/**
 * Healer cost in gold to fully restore HP.
 *
 * LotGD canon is `ln(level) * (missing + 10)`, but `ln(1) = 0` makes the
 * level-1 healer literally free, which trivialises the early-game economy.
 * We use `ln(level + 1)` so a fresh warrior actually pays for healing
 * (~7 gold per full heal at level 1 with 10 missing HP) while the cost
 * curve stays close to canon at higher levels.
 */
export function healerFullHealCost(level: number, currentHp: number, maxHp: number): number {
	const missing = Math.max(0, maxHp - currentHp);
	return Math.round(Math.log(level + 1) * (missing + 10));
}

/**
 * Soft cap on healer visits per day. The UI surfaces a warning beyond this
 * — the engine still allows you to pay, but the bartender's gossip starts
 * commenting on the bloodstains.
 */
export const HEALER_SOFT_CAP_PER_DAY = 5;

/** Cost of a gypsy seance. */
export function gypsySeanceCost(level: number): number {
	return level * 20;
}

/** Companion (mount) heal: round( ln(level+1) * (dmg+10) * 1.33 ). */
export function companionHeal(level: number, damageDealt: number): number {
	return Math.round(Math.log(level + 1) * (damageDealt + 10) * 1.33);
}

// ---------- Save format ----------

/** Bumped on any breaking change to the persisted GameState shape. */
export const SAVE_SCHEMA_VERSION = 2;

/** Multi-slot config. */
export const MAX_SAVE_SLOTS = 5;
