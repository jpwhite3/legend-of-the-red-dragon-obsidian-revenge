/**
 * Phase-7 buff system. Buffs in LORD/LotGD are explicitly day-bounded —
 * Seth's song, the fairy blessing, the smith's edge — and there is no
 * "duration" beyond "until the next dawn." We keep the runtime model
 * minimal:
 *
 *   - Each buff carries deltas for `attack`, `defense`, and `maxHp`.
 *   - `applyBuff` mutates the player's top-level fields *and* records the
 *     buff in `player.buffs`. Reading `player.attack` therefore always
 *     yields the current effective attack, with no callsite math.
 *   - `clearAllBuffs` is called from `advanceDay()` to reverse every
 *     active buff before the daily counters reset.
 *
 * Re-applying a buff with the same `id` first removes the old one, so
 * stacking Seth's song day-over-day after a save/load doesn't double-up.
 */
import type { Buff, GameState } from '../schema';

/** Apply a buff: fold its deltas into the player and record it. */
export function applyBuff(state: GameState, buff: Buff): void {
	removeBuffById(state, buff.id);
	state.player.buffs.push(buff);
	state.player.attack += buff.atkDelta;
	state.player.defense += buff.defDelta;
	state.player.maxHp += buff.maxHpDelta;
	state.player.hp = Math.min(state.player.hp + Math.max(0, buff.maxHpDelta), state.player.maxHp);
}

/** Remove a single buff by id (no-op if not present). */
export function removeBuffById(state: GameState, id: string): void {
	const idx = state.player.buffs.findIndex((b) => b.id === id);
	if (idx === -1) return;
	const buff = state.player.buffs[idx]!;
	state.player.buffs.splice(idx, 1);
	state.player.attack = Math.max(0, state.player.attack - buff.atkDelta);
	state.player.defense = Math.max(0, state.player.defense - buff.defDelta);
	state.player.maxHp = Math.max(1, state.player.maxHp - buff.maxHpDelta);
	state.player.hp = Math.min(state.player.hp, state.player.maxHp);
}

/** Reverse every active buff. Called from advanceDay before the reset. */
export function clearAllBuffs(state: GameState): void {
	while (state.player.buffs.length > 0) {
		const buff = state.player.buffs.pop()!;
		state.player.attack = Math.max(0, state.player.attack - buff.atkDelta);
		state.player.defense = Math.max(0, state.player.defense - buff.defDelta);
		state.player.maxHp = Math.max(1, state.player.maxHp - buff.maxHpDelta);
	}
	state.player.hp = Math.min(state.player.hp, state.player.maxHp);
}

/** Test helper / UI helper: returns true if any buff has the given source. */
export function hasBuffFromSource(state: GameState, source: Buff['source']): boolean {
	return state.player.buffs.some((b) => b.source === source);
}
