import {
	type ClassName,
	type Gender,
	type RaceName,
	SAVE_SCHEMA_VERSION,
	STARTING_PLAYER,
	TURNS_PER_DAY
} from './constants';
import { randomSeed } from './rng';
import type { GameState } from './schema';

/* eslint-disable @typescript-eslint/explicit-function-return-type */

export type WarriorSeed = {
	name: string;
	gender: Gender;
	race: RaceName;
	className: ClassName;
	/**
	 * If true, the player explicitly affirmed they are 18+ and opted in to
	 * mature content at character creation. Cannot be flipped on later by
	 * the settings UI — only a brand-new warrior can opt in.
	 */
	adultConsent?: boolean;
};

/** Generate an RFC4122-ish v4 UUID without bringing in a dependency. */
export function newId(): string {
	if (typeof globalThis.crypto?.randomUUID === 'function') {
		return globalThis.crypto.randomUUID();
	}
	const bytes = new Uint8Array(16);
	if (typeof globalThis.crypto?.getRandomValues === 'function') {
		globalThis.crypto.getRandomValues(bytes);
	} else {
		for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
	}
	bytes[6] = (bytes[6]! & 0x0f) | 0x40;
	bytes[8] = (bytes[8]! & 0x3f) | 0x80;
	const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
	return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex
		.slice(6, 8)
		.join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
}

/** Create a fresh game state for a brand-new warrior. */
export function newWarrior(seed: WarriorSeed, now: number = Date.now()): GameState {
	const rngSeed = randomSeed();
	const adultConsent = seed.adultConsent === true;

	return {
		meta: {
			id: newId(),
			createdAt: now,
			lastPlayedAt: now,
			totalPlayMs: 0,
			schemaVersion: SAVE_SCHEMA_VERSION,
			adultConsent,
			adultConsentAt: adultConsent ? now : null
		},
		player: {
			name: seed.name,
			gender: seed.gender,
			race: seed.race,
			className: seed.className,
			level: STARTING_PLAYER.level,
			xp: STARTING_PLAYER.xp,
			hp: STARTING_PLAYER.hp,
			maxHp: STARTING_PLAYER.maxHp,
			attack: STARTING_PLAYER.attack,
			defense: STARTING_PLAYER.defense,
			charm: STARTING_PLAYER.charm,
			gold: STARTING_PLAYER.gold,
			bank: STARTING_PLAYER.bank,
			gems: STARTING_PLAYER.gems,
			weaponTier: STARTING_PLAYER.weaponTier,
			armorTier: STARTING_PLAYER.armorTier,
			weaponName: STARTING_PLAYER.weaponName,
			armorName: STARTING_PLAYER.armorName,
			dragonKills: STARTING_PLAYER.dragonKills,
			skillPoints: { 'Death Knight': 0, Mystical: 0, Thieving: 0 },
			skillUsesToday: { 'Death Knight': 0, Mystical: 0, Thieving: 0 },
			buffs: [],
			alive: true
		},
		daily: {
			day: 1,
			openedAt: '',
			turns: TURNS_PER_DAY,
			forestFights: 0,
			flawlessRefunds: 0,
			masterFightUsed: false,
			dragonFightUsed: false,
			obsidianFightUsed: false,
			innRented: false,
			healerVisits: 0,
			gypsySeancesToday: 0,
			flirtedToday: [],
			kissedToday: [],
			laidToday: [],
			bankInterestApplied: false,
			sethSongUsed: false,
			bartenderDrinkUsed: false,
			bartenderTipUsed: false,
			pendingTurnBonus: 0
		},
		romance: {
			married: false,
			spouse: null,
			marriedAt: null,
			kids: [],
			stds: []
		},
		quest: {
			redDragonDefeated: false,
			plotPoints: [],
			sageFound: false,
			heartforgeComplete: false,
			obsidianDefeated: false,
			classChains: {
				'Death Knight': { stage: 0, trial: 0 },
				Mystical: { stage: 0, tomesRead: 0 },
				Thieving: { stage: 0, heistsDone: 0 }
			}
		},
		igm: {
			violetsCottage: {
				visitsToday: 0,
				affection: 0,
				flags: [],
				giftedToday: false,
				married: false
			},
			baraksHouse: {
				visitsToday: 0,
				affection: 0,
				gamblingDebt: 0,
				flags: [],
				cardRoundsToday: 0,
				luck: 0,
				married: false
			},
			lordCavern: { discovered: false, fightsToday: 0, subAreasUnlocked: [], flags: [] },
			pawnShop: { soldToday: 0, flags: [], buyback: [], rotatedOnDay: 0 },
			forestOuthouse: { usesToday: 0, flags: [] },
			cavernWomen: { visitsToday: 0, flags: [] }
		},
		world: {
			rngSeed,
			rngState: rngSeed,
			location: '/town',
			combat: null
		},
		log: [
			{
				t: now,
				day: 1,
				kind: 'system',
				text: `${seed.name} arrives at the gates of Tradeway, ${seed.gender.toLowerCase()} ${seed.race.toLowerCase()} ${seed.className.toLowerCase()}.`
			}
		]
	};
}
