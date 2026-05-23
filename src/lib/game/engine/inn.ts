/**
 * Phase 7 — inn services.
 *
 * Bartender Cedrik dispenses drinks (charm), tips (today's MOTD echo), and
 * a daily song from Seth Able that grants a randomly-rolled buff. NPCs
 * Violet (M PCs) and Seth (F PCs) can also be flirted with — once per day
 * each, with charm requirements that scale with romance progression.
 *
 * All reducers are pure given an Rng. The store wraps them with logging
 * and persistence.
 */
import { applyBuff } from './buffs';
import { acquirePlotPoint, hasPlotPoint } from './quest';
import { PLOT_POINTS_BY_ID } from '$lib/content';
import type { Buff, GameState } from '../schema';
import type { Rng } from '../rng';

/* -------------------------------------------------------------------------- */
/*                                 Bartender                                  */
/* -------------------------------------------------------------------------- */

export const BARTENDER_DRINK_COST = 25;
export const BARTENDER_TIP_COST = 50;

export type BartenderResult =
	| { ok: true; cost: number; charmDelta: number }
	| { ok: false; reason: 'already-served' | 'not-enough-gold'; cost: number };

/** Buy a round of ale. +1 charm. Once per day. */
export function buyDrink(state: GameState): BartenderResult {
	if (state.daily.bartenderDrinkUsed) {
		return { ok: false, reason: 'already-served', cost: BARTENDER_DRINK_COST };
	}
	if (state.player.gold < BARTENDER_DRINK_COST) {
		return { ok: false, reason: 'not-enough-gold', cost: BARTENDER_DRINK_COST };
	}
	state.player.gold -= BARTENDER_DRINK_COST;
	state.player.charm += 1;
	state.daily.bartenderDrinkUsed = true;
	return { ok: true, cost: BARTENDER_DRINK_COST, charmDelta: 1 };
}

export type BartenderTipResult =
	| {
			ok: true;
			cost: number;
			tip: string;
			plotDrop?: { id: string; name: string };
	  }
	| { ok: false; reason: 'already-served' | 'not-enough-gold'; cost: number };

const TIPS: readonly string[] = [
	'Cedrik leans in: "The hag in the woods will trade lessons for a pinch of your gut. Worth it, sometimes."',
	'Cedrik says quietly: "Olivia\'s been seen reading at the willow. Pretty thing. Bookish."',
	'Cedrik nods toward the door: "Violet\'s been looking lonely. Or maybe Barak — depends on you, hm?"',
	'Cedrik mutters: "Old Halder used to be a Death Knight. Don\'t mention it to him."',
	'Cedrik shrugs: "Outhouse in the woods? People go in. Sometimes coin comes out."',
	"Cedrik whispers: \"There's talk the dragon's mate is gathering bones. Don't whistle past graveyards.\"",
	'Cedrik chuckles: "MightyE shaves his head for traction. Not the wind, not the women."',
	'Cedrik confides: "The gypsy reads the dead, but listens to the living first. Be careful what you confess."'
];

/** Pay for a tip. Returns flavor text only — no gameplay effect, by design. */
export function buyTip(rng: Rng, state: GameState): BartenderTipResult {
	if (state.daily.bartenderTipUsed) {
		return { ok: false, reason: 'already-served', cost: BARTENDER_TIP_COST };
	}
	if (state.player.gold < BARTENDER_TIP_COST) {
		return { ok: false, reason: 'not-enough-gold', cost: BARTENDER_TIP_COST };
	}
	state.player.gold -= BARTENDER_TIP_COST;
	state.daily.bartenderTipUsed = true;

	// Mate's-Revenge: once you carry an Ember Scale, Cedrik recognises it
	// and points you to the Heartforge. Subsequent tips fall back to the
	// generic pool.
	if (hasPlotPoint(state, 'ember-scale') && !hasPlotPoint(state, 'heartforge')) {
		acquirePlotPoint(state, 'heartforge');
		const def = PLOT_POINTS_BY_ID['heartforge'];
		return {
			ok: true,
			cost: BARTENDER_TIP_COST,
			tip: 'Cedrik\'s eyes widen at the scale. He leans close: "Take that to the Heartforge — the old smithy under the cliff. He still works for those with the right scale and the right name."',
			plotDrop: { id: def.id, name: def.name }
		};
	}

	return { ok: true, cost: BARTENDER_TIP_COST, tip: rng.pick(TIPS) };
}

/* -------------------------------------------------------------------------- */
/*                              Seth Able's song                              */
/* -------------------------------------------------------------------------- */

const SONG_BUFFS: readonly {
	id: string;
	label: string;
	buff: Omit<Buff, 'source' | 'id' | 'label'>;
}[] = [
	{
		id: 'song:protection',
		label: "Seth's Protection",
		buff: { atkDelta: 0, defDelta: 2, maxHpDelta: 0 }
	},
	{
		id: 'song:fervor',
		label: "Seth's Fervor",
		buff: { atkDelta: 2, defDelta: 0, maxHpDelta: 0 }
	},
	{
		id: 'song:vigour',
		label: "Seth's Vigour",
		buff: { atkDelta: 0, defDelta: 0, maxHpDelta: 8 }
	},
	{
		id: 'song:harmony',
		label: "Seth's Harmony",
		buff: { atkDelta: 1, defDelta: 1, maxHpDelta: 4 }
	}
];

export type SongResult =
	| {
			ok: true;
			id: string;
			label: string;
			atkDelta: number;
			defDelta: number;
			maxHpDelta: number;
			plotDrop?: { id: string; name: string };
	  }
	| { ok: false; reason: 'already-listened' };

/** Listen to Seth Able's daily song. Picks one of four buffs at random. */
export function listenToSeth(rng: Rng, state: GameState): SongResult {
	if (state.daily.sethSongUsed) return { ok: false, reason: 'already-listened' };
	state.daily.sethSongUsed = true;
	const pick = rng.pick(SONG_BUFFS);
	const buff: Buff = {
		id: pick.id,
		label: pick.label,
		source: 'seth-song',
		atkDelta: pick.buff.atkDelta,
		defDelta: pick.buff.defDelta,
		maxHpDelta: pick.buff.maxHpDelta
	};
	applyBuff(state, buff);

	// Mate's-Revenge: with Heartforge knowledge in hand, Seth's verses
	// cipher the Old King's true name into the chorus. One-shot drop.
	let plotDrop: { id: string; name: string } | undefined;
	if (hasPlotPoint(state, 'heartforge') && !hasPlotPoint(state, 'true-name')) {
		acquirePlotPoint(state, 'true-name');
		const def = PLOT_POINTS_BY_ID['true-name'];
		plotDrop = { id: def.id, name: def.name };
	}

	return {
		ok: true,
		id: buff.id,
		label: buff.label,
		...pick.buff,
		...(plotDrop ? { plotDrop } : {})
	};
}

/* -------------------------------------------------------------------------- */
/*                                  Flirts                                    */
/* -------------------------------------------------------------------------- */

export type FlirtTarget = 'violet' | 'seth' | 'barak';

export type FlirtResult =
	| {
			ok: true;
			stage: 'flirt' | 'married';
			charmDelta: number;
			target: FlirtTarget;
	  }
	| {
			ok: false;
			reason: 'wrong-gender' | 'already-married-elsewhere' | 'already-flirted-today';
			target: FlirtTarget;
	  };

/**
 * Flirt with an inn NPC. One flirt per NPC per day (canonical LORD daily
 * limit). Each successful flirt grants +1 charm. Married players are
 * locked to their spouse — flirts with others are refused.
 *
 * The deeper romance ladder (kiss → lay → propose → marriage with kids)
 * lives behind the `Violet's Cottage` and `Barak's House` IGMs in Phase
 * 10. Phase 7 keeps the inn-side mechanic deliberately minimal.
 */
export function flirtWith(state: GameState, target: FlirtTarget): FlirtResult {
	if (target === 'violet' && state.player.gender !== 'Male') {
		return { ok: false, reason: 'wrong-gender', target };
	}
	if (target === 'seth' && state.player.gender !== 'Female') {
		return { ok: false, reason: 'wrong-gender', target };
	}
	if (state.romance.married && state.romance.spouse !== target) {
		return { ok: false, reason: 'already-married-elsewhere', target };
	}
	if (state.romance.married && state.romance.spouse === target) {
		return { ok: true, stage: 'married', charmDelta: 0, target };
	}
	if (state.daily.flirtedToday.includes(target)) {
		return { ok: false, reason: 'already-flirted-today', target };
	}
	state.daily.flirtedToday.push(target);
	state.player.charm += 1;
	return { ok: true, stage: 'flirt', charmDelta: 1, target };
}

export type ProposeResult =
	| { ok: true; spouse: FlirtTarget }
	| {
			ok: false;
			reason: 'wrong-gender' | 'already-married' | 'not-enough-charm';
			needCharm?: number;
	  };

/**
 * Propose marriage. Phase 7 stub: requires charm >= 20 and the right
 * gender. Phase 10 IGMs (Violet's Cottage / Barak's House) layer in the
 * full courtship — gifts, repeated visits, kids, and STDs.
 */
export function proposeMarriage(state: GameState, target: FlirtTarget, now: number): ProposeResult {
	if (state.romance.married) return { ok: false, reason: 'already-married' };
	if (target === 'violet' && state.player.gender !== 'Male')
		return { ok: false, reason: 'wrong-gender' };
	if (target === 'seth' && state.player.gender !== 'Female')
		return { ok: false, reason: 'wrong-gender' };
	const need = 20;
	if (state.player.charm < need) return { ok: false, reason: 'not-enough-charm', needCharm: need };

	state.romance.married = true;
	state.romance.spouse = target;
	state.romance.marriedAt = now;
	return { ok: true, spouse: target };
}
