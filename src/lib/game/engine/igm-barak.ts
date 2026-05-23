/**
 * Phase 10 IGM — Barak's House.
 *
 * The counterpart to Violet's Cottage, for female PCs. Mechanically the
 * mirror image: one daily visit (heal + small affection), three card
 * rounds per day for gold gambling, and a proposal track gated on
 * affection + charm.
 *
 * The card game is intentionally simple: the player bets `level * 25`
 * gold and rolls a high-card draw. A higher card wins double; lower
 * loses the stake; ties refund. The chance of winning is 50% baseline,
 * shifted up by 1.5% per point of charm (capped at 65%).
 */
import type { Rng } from '../rng';
import type { GameState } from '../schema';
import type { CombatEvent } from './combat';

export const BARAK_AFFECTION_TARGET = 20;
export const BARAK_CHARM_TARGET = 20;
export const BARAK_AFFECTION_CAP = 100;
export const BARAK_DAILY_CARDS = 3;

/* -------------------------------------------------------------------------- */
/*                                Daily visit                                 */
/* -------------------------------------------------------------------------- */

export type BarakVisitResult =
	| { ok: true; events: CombatEvent[]; healed: number; affection: number }
	| {
			ok: false;
			reason: 'wrong-gender' | 'visited-today' | 'married-elsewhere' | 'dead';
	  };

export function visitBarak(state: GameState): BarakVisitResult {
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (state.player.gender !== 'Female') return { ok: false, reason: 'wrong-gender' };
	if (state.romance.married && state.romance.spouse !== 'barak') {
		return { ok: false, reason: 'married-elsewhere' };
	}
	if (state.igm.baraksHouse.visitsToday > 0) return { ok: false, reason: 'visited-today' };

	state.igm.baraksHouse.visitsToday += 1;

	const heal = Math.ceil(state.player.maxHp * 0.25);
	const before = state.player.hp;
	state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
	const healed = state.player.hp - before;

	const beforeAff = state.igm.baraksHouse.affection;
	state.igm.baraksHouse.affection = Math.min(BARAK_AFFECTION_CAP, beforeAff + 1);
	state.player.charm += 1;

	const events: CombatEvent[] = [
		{
			kind: 'flavor',
			text: 'He pours a drink, opens a window, and tells you a story you suspect is half-invented. The bandages on your shoulder seem to come off easily.'
		},
		{ kind: 'reward', text: `+${healed} HP, +1 affection, +1 charm.` }
	];
	return { ok: true, events, healed, affection: state.igm.baraksHouse.affection };
}

/* -------------------------------------------------------------------------- */
/*                              Card gambling                                 */
/* -------------------------------------------------------------------------- */

export type CardResult =
	| {
			ok: true;
			outcome: 'win' | 'loss' | 'push';
			stake: number;
			delta: number;
			roundsRemaining: number;
			events: CombatEvent[];
	  }
	| {
			ok: false;
			reason: 'wrong-gender' | 'married-elsewhere' | 'no-rounds-left' | 'not-enough-gold' | 'dead';
	  };

export function playCards(rng: Rng, state: GameState): CardResult {
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (state.player.gender !== 'Female') return { ok: false, reason: 'wrong-gender' };
	if (state.romance.married && state.romance.spouse !== 'barak') {
		return { ok: false, reason: 'married-elsewhere' };
	}
	if (state.igm.baraksHouse.cardRoundsToday >= BARAK_DAILY_CARDS) {
		return { ok: false, reason: 'no-rounds-left' };
	}
	const stake = state.player.level * 25;
	if (state.player.gold < stake) return { ok: false, reason: 'not-enough-gold' };

	state.player.gold -= stake;
	state.igm.baraksHouse.cardRoundsToday += 1;

	const winChance = Math.min(0.65, 0.5 + state.player.charm * 0.015);
	const tieChance = 0.05;
	const roll = rng.next();

	let outcome: 'win' | 'loss' | 'push';
	let delta: number;
	if (roll < tieChance) {
		outcome = 'push';
		delta = stake; // refund
		state.player.gold += stake;
	} else if (roll < tieChance + winChance) {
		outcome = 'win';
		delta = stake; // net gain after stake refund
		state.player.gold += stake * 2;
		state.igm.baraksHouse.luck += 1;
	} else {
		outcome = 'loss';
		delta = -stake;
	}

	const events: CombatEvent[] = [];
	if (outcome === 'win') {
		events.push({
			kind: 'reward',
			text: `Your card beats his. +${stake} gold (and a wink).`
		});
	} else if (outcome === 'push') {
		events.push({
			kind: 'flavor',
			text: `Tied. He shrugs and slides your stake back.`
		});
	} else {
		events.push({
			kind: 'danger',
			text: `His card beats yours. You're out ${stake} gold.`
		});
	}

	return {
		ok: true,
		outcome,
		stake,
		delta,
		roundsRemaining: BARAK_DAILY_CARDS - state.igm.baraksHouse.cardRoundsToday,
		events
	};
}

/* -------------------------------------------------------------------------- */
/*                                  Propose                                   */
/* -------------------------------------------------------------------------- */

export type BarakProposeResult =
	| { ok: true }
	| {
			ok: false;
			reason: 'wrong-gender' | 'already-married' | 'not-enough-affection' | 'not-enough-charm';
			needAffection?: number;
			needCharm?: number;
	  };

export function proposeToBarak(state: GameState, now: number): BarakProposeResult {
	if (state.player.gender !== 'Female') return { ok: false, reason: 'wrong-gender' };
	if (state.romance.married) return { ok: false, reason: 'already-married' };
	if (state.igm.baraksHouse.affection < BARAK_AFFECTION_TARGET) {
		return {
			ok: false,
			reason: 'not-enough-affection',
			needAffection: BARAK_AFFECTION_TARGET
		};
	}
	if (state.player.charm < BARAK_CHARM_TARGET) {
		return { ok: false, reason: 'not-enough-charm', needCharm: BARAK_CHARM_TARGET };
	}

	state.romance.married = true;
	state.romance.spouse = 'barak';
	state.romance.marriedAt = now;
	state.igm.baraksHouse.married = true;
	return { ok: true };
}

/* -------------------------------------------------------------------------- */
/*                                  View                                      */
/* -------------------------------------------------------------------------- */

export type BarakView = {
	available: boolean;
	reason?: 'wrong-gender' | 'married-elsewhere';
	affection: number;
	affectionTarget: number;
	charm: number;
	charmTarget: number;
	married: boolean;
	visitedToday: boolean;
	cardRoundsRemaining: number;
	gold: number;
	stake: number;
	luck: number;
};

export function barakHouseView(state: GameState): BarakView {
	const wrongGender = state.player.gender !== 'Female';
	const marriedElsewhere = state.romance.married && state.romance.spouse !== 'barak';
	return {
		available: !wrongGender && !marriedElsewhere,
		reason: wrongGender ? 'wrong-gender' : marriedElsewhere ? 'married-elsewhere' : undefined,
		affection: state.igm.baraksHouse.affection,
		affectionTarget: BARAK_AFFECTION_TARGET,
		charm: state.player.charm,
		charmTarget: BARAK_CHARM_TARGET,
		married: state.igm.baraksHouse.married || state.romance.spouse === 'barak',
		visitedToday: state.igm.baraksHouse.visitsToday > 0,
		cardRoundsRemaining: Math.max(0, BARAK_DAILY_CARDS - state.igm.baraksHouse.cardRoundsToday),
		gold: state.player.gold,
		stake: state.player.level * 25,
		luck: state.igm.baraksHouse.luck
	};
}
