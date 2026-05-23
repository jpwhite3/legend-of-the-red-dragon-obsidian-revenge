/**
 * Phase 9 — "The Mate's Revenge" plot-point engine.
 *
 * Plot points are tracked as a string array on `state.quest.plotPoints`.
 * The engine treats them as a partial DAG (defined in
 * `$content/storyline-mate.ts`). Acquiring a plot point requires every
 * prerequisite already be present.
 *
 * The actual "what triggers this drop" decisions live in the relevant
 * gameplay surface (forest events, inn services, dragon victory, etc.).
 * This module only exposes the small reducer / query API used by those
 * surfaces and by the UI.
 */
import {
	PLOT_POINTS_BY_ID,
	PLOT_POINTS_REQUIRED,
	type PlotPointDef,
	type PlotPointId
} from '$lib/content';
import type { GameState } from '../schema';

/** Has this plot point already been acquired? */
export function hasPlotPoint(state: GameState, id: PlotPointId): boolean {
	return state.quest.plotPoints.includes(id);
}

/** All prerequisites met (and the plot point itself not yet acquired)? */
export function canAcquirePlotPoint(state: GameState, id: PlotPointId): boolean {
	const def = PLOT_POINTS_BY_ID[id];
	if (!def) return false;
	if (hasPlotPoint(state, id)) return false;
	return def.requires.every((r) => hasPlotPoint(state, r));
}

/** Already-acquired count (mostly for UI progress bars). */
export function plotProgress(state: GameState): { acquired: number; total: number } {
	const total = PLOT_POINTS_REQUIRED.length;
	const acquired = state.quest.plotPoints.filter((p) =>
		PLOT_POINTS_REQUIRED.includes(p as PlotPointId)
	).length;
	return { acquired, total };
}

export type AcquireResult =
	| { ok: true; def: PlotPointDef }
	| {
			ok: false;
			reason: 'unknown' | 'already-acquired' | 'prereq-missing';
			missing?: PlotPointId[];
	  };

/** Add a plot point to the player's collection if its prereqs are met. */
export function acquirePlotPoint(state: GameState, id: PlotPointId): AcquireResult {
	const def = PLOT_POINTS_BY_ID[id];
	if (!def) return { ok: false, reason: 'unknown' };
	if (hasPlotPoint(state, id)) return { ok: false, reason: 'already-acquired' };
	const missing = def.requires.filter((r) => !hasPlotPoint(state, r));
	if (missing.length > 0) return { ok: false, reason: 'prereq-missing', missing };
	state.quest.plotPoints.push(id);
	// Mirror legacy boolean flags on `state.quest` so UI code that reads the
	// flat fields stays in sync with the plot-points list.
	if (id === 'sage-in-hollow') state.quest.sageFound = true;
	return { ok: true, def };
}

/** Has the player gathered every plot point required to challenge the Obsidian Dragon? */
export function isObsidianReady(state: GameState): boolean {
	return PLOT_POINTS_REQUIRED.every((id) => hasPlotPoint(state, id));
}

/* -------------------------------------------------------------------------- */
/*                              Endings                                       */
/* -------------------------------------------------------------------------- */

/**
 * Pick the post-Obsidian epilogue based on charm / class / marriage state.
 * Returns an opaque id; the UI maps it to flavor text. Multiple endings
 * may apply — we return the highest-priority one. Order:
 *
 *   1. 'married'      — player is married
 *   2. 'high-charm'   — charm >= 75
 *   3. 'death-knight' — class is Death Knight
 *   4. 'mystical'     — class is Mystical
 *   5. 'thieving'     — class is Thieving
 *   6. 'stoic'        — fallback
 */
export type EndingId =
	| 'married'
	| 'high-charm'
	| 'death-knight'
	| 'mystical'
	| 'thieving'
	| 'stoic';

export function pickEnding(state: GameState): EndingId {
	if (state.romance.married) return 'married';
	if (state.player.charm >= 75) return 'high-charm';
	switch (state.player.className) {
		case 'Death Knight':
			return 'death-knight';
		case 'Mystical':
			return 'mystical';
		case 'Thieving':
			return 'thieving';
		default:
			return 'stoic';
	}
}
