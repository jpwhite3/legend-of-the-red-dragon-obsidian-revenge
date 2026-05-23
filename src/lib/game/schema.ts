import { z } from 'zod';
import {
	CLASSES,
	GENDERS,
	MAX_LEVEL,
	RACES,
	SAVE_SCHEMA_VERSION,
	SKILL_POINT_CAP
} from './constants';

/* -------------------------------------------------------------------------- */
/*                              Atomic value types                            */
/* -------------------------------------------------------------------------- */

const ClassNameSchema = z.enum(CLASSES);
const RaceNameSchema = z.enum(RACES);
const GenderSchema = z.enum(GENDERS);

/** Plot points unlocked during gameplay; freeform strings keyed on canon ids. */
const PlotPointSchema = z.string().min(1).max(64);

/* -------------------------------------------------------------------------- */
/*                                  Slices                                    */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/*                                    Buffs                                   */
/* -------------------------------------------------------------------------- */

const BuffSourceSchema = z.enum([
	'seth-song',
	'fairies',
	'innkeeper',
	'old-man',
	'forge',
	'cottage',
	'igm'
]);

const BuffSchema = z.object({
	id: z.string().min(1),
	label: z.string(),
	source: BuffSourceSchema,
	atkDelta: z.number().int(),
	defDelta: z.number().int(),
	maxHpDelta: z.number().int()
});
export type Buff = z.infer<typeof BuffSchema>;

const PlayerSchema = z.object({
	name: z.string().min(1).max(24),
	gender: GenderSchema,
	race: RaceNameSchema,
	className: ClassNameSchema,
	level: z
		.number()
		.int()
		.min(1)
		.max(MAX_LEVEL + 1), // +1 = ready for dragon
	xp: z.number().int().min(0),
	hp: z.number().int().min(0),
	maxHp: z.number().int().min(1),
	attack: z.number().int().min(0),
	defense: z.number().int().min(0),
	charm: z.number().int().min(0),
	gold: z.number().int().min(0),
	bank: z.number().int().min(0),
	gems: z.number().int().min(0),
	weaponTier: z.number().int().min(0).max(15),
	armorTier: z.number().int().min(0).max(15),
	weaponName: z.string(),
	armorName: z.string(),
	/** Cumulative dragon kills across years. */
	dragonKills: z.number().int().min(0),
	/** Skill points spent in each class. Values capped at SKILL_POINT_CAP. */
	skillPoints: z.object({
		'Death Knight': z.number().int().min(0).max(SKILL_POINT_CAP),
		Mystical: z.number().int().min(0).max(SKILL_POINT_CAP),
		Thieving: z.number().int().min(0).max(SKILL_POINT_CAP)
	}),
	/** Per-day forest-fight skill use counters; reset at newday. */
	skillUsesToday: z.object({
		'Death Knight': z.number().int().min(0),
		Mystical: z.number().int().min(0),
		Thieving: z.number().int().min(0)
	}),
	/**
	 * Active per-day buffs (Seth's song, fairy blessing, forge talisman, ...).
	 * Each buff's `atkDelta`/`defDelta`/`maxHpDelta` are also folded into the
	 * top-level `attack`/`defense`/`maxHp` fields when granted, then unwound
	 * on `advanceDay()`. Listed `default([])` so older saves missing the slot
	 * deserialise cleanly.
	 */
	buffs: z.array(BuffSchema).default([]),
	/** Set false on death; restored on newday. */
	alive: z.boolean()
});

const DailySchema = z.object({
	/** Game-day ordinal (1-based). */
	day: z.number().int().min(1),
	/** ISO date for the real-world day this game-day was opened. Empty string = never opened. */
	openedAt: z.string(),
	/** Forest turns remaining today. Decremented on each forest search. */
	turns: z.number().int().min(0),
	forestFights: z.number().int().min(0),
	/**
	 * Number of flawless-fight extra turns refunded today. Capped so that a
	 * lucky forest run can't snowball into an indefinite session.
	 */
	flawlessRefunds: z.number().int().min(0).default(0),
	masterFightUsed: z.boolean(),
	dragonFightUsed: z.boolean(),
	obsidianFightUsed: z.boolean().default(false),
	innRented: z.boolean(),
	healerVisits: z.number().int().min(0),
	gypsySeancesToday: z.number().int().min(0),
	/** NPCs flirted/kissed today (canon ids: "violet", "seth", "barak", ...). */
	flirtedToday: z.array(z.string()),
	kissedToday: z.array(z.string()),
	laidToday: z.array(z.string()),
	/** Has today's bank interest already been applied? */
	bankInterestApplied: z.boolean(),
	/** Inn services consumed today; reset at newday. */
	sethSongUsed: z.boolean().default(false),
	bartenderDrinkUsed: z.boolean().default(false),
	bartenderTipUsed: z.boolean().default(false),
	/**
	 * Number of extra turns to grant tomorrow on top of TURNS_PER_DAY.
	 * Set by the marriage-night vignette (+1) and consumed by advanceDay.
	 * Capped on consumption so it can't snowball.
	 */
	pendingTurnBonus: z.number().int().min(0).default(0)
});

const RomanceSchema = z.object({
	married: z.boolean(),
	spouse: z.string().nullable(),
	marriedAt: z.number().int().min(0).nullable(),
	kids: z.array(z.string()),
	stds: z.array(z.string())
});

const QuestSchema = z.object({
	/** Has the original Red Dragon been slain at least once? */
	redDragonDefeated: z.boolean(),
	/** Mate's Revenge plot points uncovered (canon ids). */
	plotPoints: z.array(PlotPointSchema),
	/** Hidden Sage discovered? Gates the lore-dump. */
	sageFound: z.boolean(),
	/** Heartforge anti-dragon gear forged? Gates the Obsidian fight. */
	heartforgeComplete: z.boolean(),
	/** Obsidian (mate) Dragon defeated. */
	obsidianDefeated: z.boolean(),
	/** Class-specific advancement state; canonical chains live in $content/encounters. */
	classChains: z.object({
		'Death Knight': z.object({ stage: z.number().int().min(0), trial: z.number().int().min(0) }),
		Mystical: z.object({ stage: z.number().int().min(0), tomesRead: z.number().int().min(0) }),
		Thieving: z.object({ stage: z.number().int().min(0), heistsDone: z.number().int().min(0) })
	})
});

/**
 * A pawn-shop buyback row, persisted so the daily inventory stays
 * stable across visits. Items are stored as { kind, name, tier, price }.
 * Price is already discounted (60% of the new-item price).
 */
const PawnRowSchema = z.object({
	kind: z.enum(['weapon', 'armor']),
	name: z.string(),
	tier: z.number().int().min(1),
	price: z.number().int().min(0)
});

/** Per-IGM state slices. Defined open-ended so each IGM module owns its own keys. */
const IgmStateSchema = z.object({
	violetsCottage: z.object({
		visitsToday: z.number().int().min(0),
		affection: z.number().int().min(0),
		flags: z.array(z.string()),
		giftedToday: z.boolean().default(false),
		married: z.boolean().default(false)
	}),
	baraksHouse: z.object({
		visitsToday: z.number().int().min(0),
		affection: z.number().int().min(0),
		gamblingDebt: z.number().int().min(0),
		flags: z.array(z.string()),
		cardRoundsToday: z.number().int().min(0).default(0),
		luck: z.number().int().min(0).default(0),
		married: z.boolean().default(false)
	}),
	lordCavern: z.object({
		discovered: z.boolean(),
		fightsToday: z.number().int().min(0),
		subAreasUnlocked: z.array(z.string()),
		flags: z.array(z.string())
	}),
	pawnShop: z.object({
		soldToday: z.number().int().min(0),
		flags: z.array(z.string()),
		buyback: z.array(PawnRowSchema).default([]),
		rotatedOnDay: z.number().int().min(0).default(0)
	}),
	forestOuthouse: z.object({
		usesToday: z.number().int().min(0),
		flags: z.array(z.string())
	}),
	/**
	 * The Cavern Women sub-area. Gated by meta.adultConsent && settings.matureContent.
	 * Defaulted so v1 saves migrate cleanly into an empty, untouched state.
	 */
	cavernWomen: z
		.object({
			visitsToday: z.number().int().min(0).default(0),
			flags: z.array(z.string()).default([])
		})
		.default({ visitsToday: 0, flags: [] })
});

export type PawnRow = z.infer<typeof PawnRowSchema>;

/**
 * Live combat state. Present iff the player is mid-fight (forest, master,
 * dragon, IGM-cavern, etc.). Persisted so that closing a tab and resuming
 * doesn't void an in-progress encounter.
 */
const CombatSchema = z.object({
	/** Where the fight originated; drives victory/defeat routing. */
	context: z.enum(['forest', 'graveyard', 'master', 'dragon', 'obsidian', 'igm', 'cavern']),
	/** A creature snapshot — buffed copy, never the raw content table entry. */
	enemy: z.object({
		name: z.string(),
		level: z.number().int().min(1),
		weapon: z.string(),
		hp: z.number().int(),
		maxHp: z.number().int().min(1),
		attack: z.number().int().min(0),
		defense: z.number().int().min(0),
		gold: z.number().int().min(0),
		xp: z.number().int().min(0),
		winText: z.string(),
		loseText: z.string()
	}),
	/** Has the player taken any damage this fight? Used for flawless-fight detection. */
	playerTookDamage: z.boolean(),
	/** Did the enemy land first hit this fight? */
	surprised: z.boolean(),
	/** True once victory or defeat is locked in; UI shows the resolution panel. */
	resolved: z.enum(['victory', 'defeat']).nullable()
});

const WorldSchema = z.object({
	rngSeed: z.number().int().min(0).max(0xffffffff),
	rngState: z.number().int().min(0).max(0xffffffff),
	/** Current location id (free-form path-ish key). */
	location: z.string(),
	/** Current fight, if any. */
	combat: CombatSchema.nullable()
});

const MetaSchema = z.object({
	id: z.string().uuid(),
	createdAt: z.number().int().min(0),
	lastPlayedAt: z.number().int().min(0),
	totalPlayMs: z.number().int().min(0),
	/** Schema version this save was last written with. Lets migrate.ts upgrade older saves. */
	schemaVersion: z.literal(SAVE_SCHEMA_VERSION),
	/**
	 * Per-warrior 18+ affirmation captured at character creation. When true,
	 * the player explicitly confirmed adult age AND opted in to mature content
	 * for this save. The runtime `settings.matureContent` switch is layered on
	 * top so the player can disable mature content in a public space without
	 * losing the consent flag.
	 *
	 * Defaulted false so older saves migrate cleanly into "no mature content".
	 * Once false, it can only be flipped by creating a new warrior — never by
	 * the settings UI.
	 */
	adultConsent: z.boolean().default(false),
	/** Wall-clock ms when adultConsent was set, or null if never. */
	adultConsentAt: z.number().int().min(0).nullable().default(null)
});

/* -------------------------------------------------------------------------- */
/*                              Top-level GameState                           */
/* -------------------------------------------------------------------------- */

export const GameStateSchema = z.object({
	meta: MetaSchema,
	player: PlayerSchema,
	daily: DailySchema,
	romance: RomanceSchema,
	quest: QuestSchema,
	igm: IgmStateSchema,
	world: WorldSchema,
	/** Combat log / event-feed for the current screen, capped client-side. */
	log: z.array(
		z.object({
			t: z.number().int().min(0),
			/**
			 * In-game day this entry was logged on. Optional for back-compat with
			 * pre-`day`-tracking saves — the news view falls back to omitting the
			 * prefix when this is unset.
			 */
			day: z.number().int().min(1).optional(),
			kind: z.enum(['info', 'damage', 'reward', 'flavor', 'system', 'danger']),
			text: z.string()
		})
	)
});

export type GameState = z.infer<typeof GameStateSchema>;
export type Player = GameState['player'];
export type Daily = GameState['daily'];
export type Romance = GameState['romance'];
export type Quest = GameState['quest'];
export type IgmState = GameState['igm'];
export type World = GameState['world'];
export type Meta = GameState['meta'];
export type CombatState = NonNullable<World['combat']>;
export type CombatEnemy = CombatState['enemy'];

/* -------------------------------------------------------------------------- */
/*                          Slot metadata (lightweight)                       */
/* -------------------------------------------------------------------------- */

/**
 * Cheap summary kept alongside each save slot. The slot picker reads only
 * metadata so the UI stays snappy without deserializing a full game state.
 */
export const SaveSlotMetaSchema = z.object({
	slotId: z.number().int().min(0),
	exists: z.boolean(),
	warriorName: z.string().optional(),
	level: z.number().int().min(1).optional(),
	day: z.number().int().min(1).optional(),
	className: ClassNameSchema.optional(),
	dragonKills: z.number().int().min(0).optional(),
	lastPlayedAt: z.number().int().min(0).optional(),
	schemaVersion: z.number().int().min(1).optional()
});

export type SaveSlotMeta = z.infer<typeof SaveSlotMetaSchema>;

/* -------------------------------------------------------------------------- */
/*                              Hall of Fame entry                            */
/* -------------------------------------------------------------------------- */

export const HofEntrySchema = z.object({
	id: z.string().uuid(),
	warriorName: z.string(),
	className: ClassNameSchema,
	race: RaceNameSchema,
	level: z.number().int().min(1),
	dragonKills: z.number().int().min(0),
	obsidianDefeated: z.boolean(),
	day: z.number().int().min(1),
	gold: z.number().int().min(0),
	endedAt: z.number().int().min(0),
	cause: z.enum(['dragon-slain', 'obsidian-slain', 'died'])
});

export type HofEntry = z.infer<typeof HofEntrySchema>;
