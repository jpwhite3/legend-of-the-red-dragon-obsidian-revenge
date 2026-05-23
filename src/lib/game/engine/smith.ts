/**
 * Phase 9 — the Heartforge smith.
 *
 * The Heartforge is a one-purpose location: the player visits with the
 * Ember Scale and the True Name, the smith drinks them in like fuel, and
 * the Old King's Blade walks back out with the player. There is no
 * conventional weapon shop here.
 */
import { acquirePlotPoint, hasPlotPoint } from './quest';
import { PLOT_POINTS_BY_ID } from '$lib/content';
import type { GameState } from '../schema';

export type ForgeResult =
	| { ok: true; plotDrop: { id: string; name: string } }
	| { ok: false; reason: 'forge-not-known' | 'true-name-required' | 'already-forged' };

/**
 * Visit the smith. Forges the Old King's Blade if you carry both the
 * Ember Scale and the True Name. Idempotent — repeated visits after the
 * blade is forged simply report `already-forged`.
 */
export function forgeBlade(state: GameState): ForgeResult {
	if (!hasPlotPoint(state, 'heartforge')) return { ok: false, reason: 'forge-not-known' };
	if (hasPlotPoint(state, 'old-kings-blade')) return { ok: false, reason: 'already-forged' };
	if (!hasPlotPoint(state, 'true-name')) return { ok: false, reason: 'true-name-required' };

	acquirePlotPoint(state, 'old-kings-blade');
	state.quest.heartforgeComplete = true;
	const def = PLOT_POINTS_BY_ID['old-kings-blade'];
	return { ok: true, plotDrop: { id: def.id, name: def.name } };
}
