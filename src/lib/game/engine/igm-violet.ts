/**
 * Phase 10 IGM — Violet's Cottage.
 *
 * Extended romance for male PCs. Builds on the inn's daily flirt by adding
 * gift-giving (one gift per day, three tiers), full-day visits (HP +
 * a small amount of charm), and an explicit proposal once both
 * affection and charm have built up enough. Marriage flows through
 * `state.romance` so it composes with the rest of the game (the inn
 * flirt locks to the spouse, the obsidian dragon ending uses
 * `romance.spouse`, etc.).
 */
import type { GameState } from '../schema';
import type { CombatEvent } from './combat';

export const VIOLET_AFFECTION_TARGET = 20;
export const VIOLET_CHARM_TARGET = 20;
export const VIOLET_AFFECTION_CAP = 100;

/* -------------------------------------------------------------------------- */
/*                                   Gifts                                    */
/* -------------------------------------------------------------------------- */

export type VioletGiftId = 'flower' | 'chocolates' | 'jewelry';

export type VioletGiftDef = {
	id: VioletGiftId;
	label: string;
	cost: number;
	affection: number;
	flavor: string;
};

export const VIOLET_GIFTS: readonly VioletGiftDef[] = [
	{
		id: 'flower',
		label: 'A wildflower bouquet',
		cost: 50,
		affection: 1,
		flavor: '"They smell like home," she says, eyes shining.'
	},
	{
		id: 'chocolates',
		label: 'A box of village chocolates',
		cost: 250,
		affection: 3,
		flavor: 'She offers you one. You let her keep them all.'
	},
	{
		id: 'jewelry',
		label: 'A silver pendant',
		cost: 1500,
		affection: 7,
		flavor: 'She catches it against her collarbone and goes very quiet.'
	}
];

export type GiftResult =
	| { ok: true; affection: number; gift: VioletGiftDef; events: CombatEvent[] }
	| {
			ok: false;
			reason:
				| 'wrong-gender'
				| 'gifted-today'
				| 'married-elsewhere'
				| 'unknown-gift'
				| 'not-enough-gold';
	  };

export function giveGift(state: GameState, id: VioletGiftId): GiftResult {
	if (state.player.gender !== 'Male') return { ok: false, reason: 'wrong-gender' };
	if (state.romance.married && state.romance.spouse !== 'violet') {
		return { ok: false, reason: 'married-elsewhere' };
	}
	const gift = VIOLET_GIFTS.find((g) => g.id === id);
	if (!gift) return { ok: false, reason: 'unknown-gift' };
	if (state.igm.violetsCottage.giftedToday) return { ok: false, reason: 'gifted-today' };
	if (state.player.gold < gift.cost) return { ok: false, reason: 'not-enough-gold' };

	state.player.gold -= gift.cost;
	const before = state.igm.violetsCottage.affection;
	state.igm.violetsCottage.affection = Math.min(VIOLET_AFFECTION_CAP, before + gift.affection);
	state.igm.violetsCottage.giftedToday = true;
	state.player.charm += 1;

	return {
		ok: true,
		affection: state.igm.violetsCottage.affection,
		gift,
		events: [
			{ kind: 'flavor', text: gift.flavor },
			{
				kind: 'reward',
				text: `+${state.igm.violetsCottage.affection - before} affection, +1 charm.`
			}
		]
	};
}

/* -------------------------------------------------------------------------- */
/*                                   Visit                                    */
/* -------------------------------------------------------------------------- */

export type VisitResult =
	| { ok: true; events: CombatEvent[]; healed: number; affection: number }
	| {
			ok: false;
			reason: 'wrong-gender' | 'visited-today' | 'married-elsewhere' | 'dead';
	  };

/** A daily visit. Restores 25% maxHp and grants a small affection bump. */
export function visitVioletCottage(state: GameState): VisitResult {
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (state.player.gender !== 'Male') return { ok: false, reason: 'wrong-gender' };
	if (state.romance.married && state.romance.spouse !== 'violet') {
		return { ok: false, reason: 'married-elsewhere' };
	}
	if (state.igm.violetsCottage.visitsToday > 0) {
		return { ok: false, reason: 'visited-today' };
	}

	state.igm.violetsCottage.visitsToday += 1;

	const heal = Math.ceil(state.player.maxHp * 0.25);
	const before = state.player.hp;
	state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
	const healed = state.player.hp - before;

	const beforeAff = state.igm.violetsCottage.affection;
	state.igm.violetsCottage.affection = Math.min(VIOLET_AFFECTION_CAP, beforeAff + 1);
	state.player.charm += 1;

	const events: CombatEvent[] = [
		{
			kind: 'flavor',
			text: 'You spend the afternoon by her hearth. She mends a tear in your cloak, and asks you nothing about the woods.'
		},
		{ kind: 'reward', text: `+${healed} HP, +1 affection, +1 charm.` }
	];
	return {
		ok: true,
		events,
		healed,
		affection: state.igm.violetsCottage.affection
	};
}

/* -------------------------------------------------------------------------- */
/*                                  Propose                                   */
/* -------------------------------------------------------------------------- */

export type VioletProposeResult =
	| { ok: true }
	| {
			ok: false;
			reason: 'wrong-gender' | 'already-married' | 'not-enough-affection' | 'not-enough-charm';
			needAffection?: number;
			needCharm?: number;
	  };

export function proposeToViolet(state: GameState, now: number): VioletProposeResult {
	if (state.player.gender !== 'Male') return { ok: false, reason: 'wrong-gender' };
	if (state.romance.married) return { ok: false, reason: 'already-married' };
	if (state.igm.violetsCottage.affection < VIOLET_AFFECTION_TARGET) {
		return {
			ok: false,
			reason: 'not-enough-affection',
			needAffection: VIOLET_AFFECTION_TARGET
		};
	}
	if (state.player.charm < VIOLET_CHARM_TARGET) {
		return { ok: false, reason: 'not-enough-charm', needCharm: VIOLET_CHARM_TARGET };
	}

	state.romance.married = true;
	state.romance.spouse = 'violet';
	state.romance.marriedAt = now;
	state.igm.violetsCottage.married = true;
	return { ok: true };
}

/* -------------------------------------------------------------------------- */
/*                                Read-only view                              */
/* -------------------------------------------------------------------------- */

export type CottageView = {
	available: boolean;
	reason?: 'wrong-gender' | 'married-elsewhere';
	affection: number;
	affectionTarget: number;
	charm: number;
	charmTarget: number;
	married: boolean;
	visitedToday: boolean;
	giftedToday: boolean;
	gold: number;
};

export function violetCottageView(state: GameState): CottageView {
	const wrongGender = state.player.gender !== 'Male';
	const marriedElsewhere = state.romance.married && state.romance.spouse !== 'violet';
	return {
		available: !wrongGender && !marriedElsewhere,
		reason: wrongGender ? 'wrong-gender' : marriedElsewhere ? 'married-elsewhere' : undefined,
		affection: state.igm.violetsCottage.affection,
		affectionTarget: VIOLET_AFFECTION_TARGET,
		charm: state.player.charm,
		charmTarget: VIOLET_CHARM_TARGET,
		married: state.igm.violetsCottage.married || state.romance.spouse === 'violet',
		visitedToday: state.igm.violetsCottage.visitsToday > 0,
		giftedToday: state.igm.violetsCottage.giftedToday,
		gold: state.player.gold
	};
}
