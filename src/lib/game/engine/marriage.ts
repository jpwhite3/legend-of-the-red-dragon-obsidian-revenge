/**
 * Phase 14 — fade-to-black marriage-night vignette.
 *
 * Marriage already exists as a status flag on `state.romance.married` (set by
 * proposeToViolet / proposeToBarak / the inn's marriage stub). Up to this
 * point there was no narrative payoff. This module ships that payoff: a
 * single tasteful per-day vignette, gated by `isMatureUnlocked()`, that:
 *   - marks the spouse in `daily.laidToday` (one consummation per day),
 *   - grants +2 charm,
 *   - restores HP to full,
 *   - sets `daily.pendingTurnBonus = max(current, 1)` so the next day starts
 *     with one extra forest turn — the "well-rested" carry-over the plan calls
 *     for.
 *
 * Pure reducer. Settings/UI gate by passing `adultUnlocked = true`.
 */
import type { GameState } from '../schema';
import type { CombatEvent } from './combat';

export type Spouse = 'violet' | 'barak' | 'seth';

const SUPPORTED_SPOUSES: readonly Spouse[] = ['violet', 'barak', 'seth'];

export type MarriageNightResult =
	| {
			ok: true;
			spouse: Spouse;
			events: CombatEvent[];
			charmDelta: number;
			healed: number;
			pendingTurnBonus: number;
	  }
	| {
			ok: false;
			reason:
				| 'dead'
				| 'consent-required'
				| 'not-married'
				| 'unsupported-spouse'
				| 'already-used-today';
	  };

function spouseFlavor(spouse: Spouse): { setup: string; close: string } {
	switch (spouse) {
		case 'violet':
			return {
				setup:
					'Violet draws the curtains. The lanterns gutter low. She kisses you once, slowly, and you let the world get small.',
				close: 'You wake at first light, tangled in her hair. The cottage smells of bread and rain.'
			};
		case 'barak':
			return {
				setup:
					'Barak banks the fire and bars the door. He kisses the scar on your shoulder and laughs the laugh of a man who has finally arrived somewhere.',
				close: 'You wake to him already up, sharpening a knife by the window, humming.'
			};
		case 'seth':
			return {
				setup:
					'Seth tunes one last string and sets the lute aside. The room above the inn is warm with the candle he keeps for you. He hums a verse no one else will ever hear.',
				close: 'You wake to the inn stirring below. He is already gone to play the morning round.'
			};
	}
}

export function consummateMarriage(
	state: GameState,
	adultUnlocked: boolean
): MarriageNightResult {
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (!adultUnlocked) return { ok: false, reason: 'consent-required' };
	if (!state.romance.married || !state.romance.spouse) {
		return { ok: false, reason: 'not-married' };
	}
	const spouse = state.romance.spouse as Spouse;
	if (!SUPPORTED_SPOUSES.includes(spouse)) {
		return { ok: false, reason: 'unsupported-spouse' };
	}
	if (state.daily.laidToday.includes(spouse)) {
		return { ok: false, reason: 'already-used-today' };
	}

	state.daily.laidToday.push(spouse);

	const charmDelta = 2;
	state.player.charm += charmDelta;

	const before = state.player.hp;
	state.player.hp = state.player.maxHp;
	const healed = state.player.hp - before;

	state.daily.pendingTurnBonus = Math.max(state.daily.pendingTurnBonus ?? 0, 1);

	const flavor = spouseFlavor(spouse);
	const events: CombatEvent[] = [
		{ kind: 'flavor', text: flavor.setup },
		{ kind: 'flavor', text: flavor.close },
		{
			kind: 'reward',
			text: `+${charmDelta} charm, full HP, and you'll wake tomorrow with one extra forest turn.`
		}
	];

	return {
		ok: true,
		spouse,
		events,
		charmDelta,
		healed,
		pendingTurnBonus: state.daily.pendingTurnBonus
	};
}
