/**
 * Zod schemas for content tables ported from Legend of the Green Dragon's
 * SQL installer. Each emitted content module re-validates against the matching
 * schema in tests so a typo in the extractor turns into a unit-test failure
 * before it ships.
 */
import { z } from 'zod';

const NonEmptyString = z.string().min(1);

/* -------------------------------------------------------------------------- */
/*                                  Creatures                                 */
/* -------------------------------------------------------------------------- */

export const CreatureSchema = z.object({
	id: z.number().int().min(1),
	name: NonEmptyString,
	level: z.number().int().min(1).max(20),
	weapon: NonEmptyString,
	/** Flavor text shown when the player wins. */
	winText: z.string(),
	/** Flavor text shown when the creature wins (often empty in LotGD). */
	loseText: z.string(),
	gold: z.number().int().min(0),
	xp: z.number().int().min(0),
	hp: z.number().int().min(1),
	attack: z.number().int().min(0),
	defense: z.number().int().min(0),
	/** Original LotGD AI script (PHP). Kept verbatim for future port; never executed. */
	aiScript: z.string().nullable(),
	/** Original LotGD content author credit. */
	createdBy: z.string(),
	forest: z.boolean(),
	graveyard: z.boolean()
});
export type Creature = z.infer<typeof CreatureSchema>;

/* -------------------------------------------------------------------------- */
/*                                Weapons / Armor                             */
/* -------------------------------------------------------------------------- */

export const ItemSchema = z.object({
	name: NonEmptyString,
	price: z.number().int().min(0),
	/** Equipment tier (1-15), corresponds to player level requirement. */
	tier: z.number().int().min(1).max(15),
	/**
	 * The actual attack (weapon) or defense (armor) bonus this item grants
	 * to the player when equipped. Within a tier we spread the bonus across
	 * `tier - 1`, `tier`, `tier + 1` so within-tier picks are meaningfully
	 * different. Cheaper items in a tier have lower bonus; pricier items
	 * have higher bonus. Optional for back-compat; defaults to `tier`.
	 */
	bonus: z.number().int().min(0).max(16).optional(),
	/**
	 * Theme group. LotGD uses an integer ("flavor") so each tier offers ~14
	 * differently-named choices at the same price/power point (e.g. set 0 is
	 * gardening tools, set 1 is sparring gear, etc.). We keep it for variety.
	 */
	set: z.number().int().min(0)
});
export type Item = z.infer<typeof ItemSchema>;

/**
 * Return the equipped-stat bonus for an item, with a back-compat fallback to
 * the legacy tier value when `bonus` is absent (e.g. very old saves).
 */
export function itemBonus(item: Item): number {
	return item.bonus ?? item.tier;
}

/* -------------------------------------------------------------------------- */
/*                                  Masters                                   */
/* -------------------------------------------------------------------------- */

export const MasterSchema = z.object({
	id: z.number().int().min(1),
	name: NonEmptyString,
	level: z.number().int().min(1).max(15),
	weapon: NonEmptyString,
	winText: z.string(),
	loseText: z.string(),
	hp: z.number().int().min(1),
	attack: z.number().int().min(0),
	defense: z.number().int().min(0)
});
export type Master = z.infer<typeof MasterSchema>;

/* -------------------------------------------------------------------------- */
/*                                   Titles                                   */
/* -------------------------------------------------------------------------- */

export const TitleSchema = z.object({
	/** Dragon-kill threshold (0 = brand-new warrior, 1 = first DK earned, ...) */
	dragonKills: z.number().int().min(0),
	masculine: NonEmptyString,
	feminine: NonEmptyString
});
export type Title = z.infer<typeof TitleSchema>;

/* -------------------------------------------------------------------------- */
/*                                   Mounts                                   */
/* -------------------------------------------------------------------------- */

export const MountSchema = z.object({
	id: z.number().int().min(1),
	name: NonEmptyString,
	description: z.string(),
	category: z.string(),
	/** Per-fight attack-modifier rounds when riding this mount. */
	rounds: z.number().int().min(0),
	/** Multiplier on player's attack pool while the mount is fighting. */
	attackMod: z.number().min(0),
	/** DK cost to buy. */
	costDks: z.number().int().min(0),
	/** Gem cost to buy. */
	costGems: z.number().int().min(0),
	/** Gold cost to buy. */
	costGold: z.number().int().min(0)
});
export type Mount = z.infer<typeof MountSchema>;

/* -------------------------------------------------------------------------- */
/*                                 Companions                                 */
/* -------------------------------------------------------------------------- */

export const CompanionSchema = z.object({
	id: z.number().int().min(1),
	name: NonEmptyString,
	category: NonEmptyString,
	description: z.string(),
	attack: z.number().int().min(0),
	attackPerLevel: z.number().int().min(0),
	defense: z.number().int().min(0),
	defensePerLevel: z.number().int().min(0),
	maxHp: z.number().int().min(0),
	maxHpPerLevel: z.number().int().min(0),
	costDks: z.number().int().min(0),
	costGems: z.number().int().min(0),
	costGold: z.number().int().min(0),
	joinText: z.string(),
	dyingText: z.string()
});
export type Companion = z.infer<typeof CompanionSchema>;
