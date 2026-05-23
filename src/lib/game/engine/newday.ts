/**
 * The "new day" reducer: resets per-day counters, revives the player from the
 * graveyard, applies bank interest, refills HP.
 */
import { TURNS_PER_DAY } from '../constants';
import type { Rng } from '../rng';
import type { GameState } from '../schema';
import { clearAllBuffs } from './buffs';
import { applyDailyInterest, type InterestResult } from './economy';

export type NewDayResult = {
	day: number;
	revived: boolean;
	interest: InterestResult;
	/** How many in-game days advanced this call (>= 1). */
	daysElapsed: number;
};

/**
 * Advance to the next game day. Pure aside from `Date.now()` writes to
 * `daily.openedAt`, which the caller can inject for deterministic tests
 * via the optional `nowIso` argument.
 *
 * The optional `daysToAdvance` (default 1) is used by the real-world day
 * rollover on load: if a player closes the tab on Monday and returns on
 * Thursday, three calendar days have passed, so we tick `daily.day` by
 * three. Daily counters reset once regardless (you can't bank N days of
 * "saved up" forest turns by being away), and bank interest only applies
 * once (kinder to the player than compounding N times).
 *
 * Order of operations matches LotGD's `newday.php`:
 *   1. interest is computed against *yesterday's* turns/balance
 *   2. counters reset, HP/turns refill, player revives
 */
export function advanceDay(
	rng: Rng,
	state: GameState,
	nowIso: string = new Date().toISOString(),
	daysToAdvance = 1
): NewDayResult {
	const interest = applyDailyInterest(rng, state);

	const daysElapsed = Math.max(1, Math.floor(daysToAdvance));
	const day = state.daily.day + daysElapsed;
	const revived = !state.player.alive;

	// Consume the carry-over from yesterday's marriage-night (or future
	// rewards that grant extra turns "tomorrow"). Cap so a string of
	// unused bonuses can't ratchet the daily turn pool past sanity.
	const bonusTurns = Math.min(5, Math.max(0, state.daily.pendingTurnBonus ?? 0));

	state.daily = {
		day,
		openedAt: nowIso,
		turns: TURNS_PER_DAY + bonusTurns,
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
	};

	state.player.skillUsesToday = { 'Death Knight': 0, Mystical: 0, Thieving: 0 };
	clearAllBuffs(state);
	state.player.alive = true;
	state.player.hp = state.player.maxHp;

	state.igm.violetsCottage.visitsToday = 0;
	state.igm.violetsCottage.giftedToday = false;
	state.igm.baraksHouse.visitsToday = 0;
	state.igm.baraksHouse.cardRoundsToday = 0;
	state.igm.lordCavern.fightsToday = 0;
	// Cavern sub-area "used today" markers are flag entries with a fixed
	// prefix; clear them on rollover so each sub-area refills its daily use.
	state.igm.lordCavern.flags = state.igm.lordCavern.flags.filter(
		(f) => !f.startsWith('cavern:used:')
	);
	state.igm.pawnShop.soldToday = 0;
	// pawnShop.buyback rotates lazily on first visit (compares
	// `rotatedOnDay` to `daily.day`), so no explicit reset is needed.
	state.igm.forestOuthouse.usesToday = 0;
	state.igm.cavernWomen.visitsToday = 0;

	state.world.combat = null;
	state.world.location = '/town';

	return { day, revived, interest, daysElapsed };
}
