import { browser } from '$app/environment';
import { applyAttackRound, applyFlee, type CombatEvent } from '../engine/combat';
import {
	browseArmorShop,
	browseWeaponShop,
	buyArmor,
	buySeance,
	buyWeapon,
	depositGold,
	payHealer,
	quoteHealer,
	quoteInn,
	rentInnRoom,
	withdrawGold,
	type BankResult,
	type BuyResult,
	type GearQuote,
	type HealResult,
	type HealerQuote,
	type InnQuote,
	type InnResult,
	type SeanceResult,
	type ShopRow
} from '../engine/economy';
import {
	dismissCombat,
	handleDefeat,
	handleVictory,
	searchForest,
	type DefeatPenalty,
	type ForestSearchOutcome,
	type VictoryReward
} from '../engine/forest';
import {
	canChallengeDragon,
	handleDragonDefeat,
	handleDragonVictory,
	startDragonFight,
	type DragonDefeatPenalty,
	type DragonGate,
	type DragonVictoryReward
} from '../engine/dragons';
import {
	canChallengeObsidian,
	handleObsidianDefeat,
	handleObsidianVictory,
	startObsidianFight,
	type ObsidianDefeatPenalty,
	type ObsidianGate,
	type ObsidianVictoryReward
} from '../engine/obsidian';
import { forgeBlade, type ForgeResult } from '../engine/smith';
import { isObsidianReady, plotProgress } from '../engine/quest';
import {
	browsePawnShop,
	buyFromPawn,
	ensureDailyInventory,
	sellGems,
	type PawnBuyResult,
	type PawnView,
	type SellGemsResult
} from '../engine/igm-pawn';
import { useOuthouse, type OuthouseResult } from '../engine/igm-outhouse';
import {
	canEnterCavern,
	cavernFightsRemaining,
	drinkWaterfall,
	mineDiamonds,
	searchCavern,
	subAreaUsedToday,
	visitOldMagician,
	type CavernGate,
	type CavernSearchOutcome,
	type SubAreaId,
	type SubAreaResult
} from '../engine/igm-cavern';
import {
	canVisitCavernWomen,
	cureStdCost,
	cureStds,
	visitCavernWomen,
	type CavernWomenGate,
	type CavernWomenVisitResult,
	type CureStdResult
} from '../engine/igm-cavern-women';
import { consummateMarriage, type MarriageNightResult } from '../engine/marriage';
import {
	giveGift,
	proposeToViolet,
	violetCottageView,
	visitVioletCottage,
	type CottageView,
	type GiftResult,
	type VioletGiftId,
	type VioletProposeResult,
	type VisitResult as VioletVisitResult
} from '../engine/igm-violet';
import {
	barakHouseView,
	playCards,
	proposeToBarak,
	visitBarak,
	type BarakProposeResult,
	type BarakView,
	type BarakVisitResult,
	type CardResult
} from '../engine/igm-barak';
import {
	BARTENDER_DRINK_COST,
	BARTENDER_TIP_COST,
	buyDrink,
	buyTip,
	flirtWith,
	listenToSeth,
	proposeMarriage,
	type BartenderResult,
	type BartenderTipResult,
	type FlirtResult,
	type FlirtTarget,
	type ProposeResult,
	type SongResult
} from '../engine/inn';
import { advanceDay, type NewDayResult } from '../engine/newday';
import {
	canChallengeMaster,
	currentTitle,
	handleMasterDefeat,
	handleMasterVictory,
	startMasterFight,
	xpRequiredFor,
	type ChallengeGate,
	type MasterDefeat,
	type MasterVictory
} from '../engine/progression';
import { newId, newWarrior, type WarriorSeed } from '../factory';
import { createRng } from '../rng';
import { formatGold } from '$lib/util/fmt';
import { type GameState, type HofEntry } from '../schema';
import {
	deleteSlot,
	exportSave,
	getActiveSlot,
	importSave,
	loadSlot,
	recordHofEntry,
	saveSlot,
	setActiveSlot
} from '../save';

/**
 * The single source of truth for the active warrior's game state.
 *
 * Mutations go through methods on this store so we can:
 *   1. Validate via Zod before persisting.
 *   2. Throttle autosave to disk (debounced 400ms after the last change).
 *   3. Maintain a small log buffer for the on-screen event feed.
 *
 * Components read state with `game.state` (returns a deeply-reactive proxy).
 * Actions return promises only when they touch IndexedDB.
 */

const AUTOSAVE_DEBOUNCE_MS = 400;
const LOG_BUFFER_LIMIT = 100;

class GameStore {
	#state = $state<GameState | null>(null);
	#slotId = $state<number | null>(null);
	#status = $state<'idle' | 'loading' | 'saving' | 'error'>('idle');
	#error = $state<string | null>(null);

	#saveTimer: ReturnType<typeof setTimeout> | null = null;
	#dirty = false;

	get state(): GameState | null {
		return this.#state;
	}
	get slotId(): number | null {
		return this.#slotId;
	}
	get status() {
		return this.#status;
	}
	get error() {
		return this.#error;
	}
	get hasWarrior(): boolean {
		return this.#state !== null;
	}

	/** Replace state wholesale (used by load and import flows). Marks the store clean. */
	#hydrate(state: GameState, slotId: number | null): void {
		this.#state = state;
		this.#slotId = slotId;
		this.#dirty = false;
		this.#error = null;
		if (slotId !== null) setActiveSlot(slotId);
		this.#maybeRolloverDays();
	}

	/**
	 * Check whether one or more real-world calendar days have passed since the
	 * player last opened this save. If so, advance the in-game day to match
	 * so the daily-cadence design (forest turns, master fight, IGM uses, bank
	 * interest) doesn't stall just because the tab was closed.
	 */
	#maybeRolloverDays(): void {
		if (!browser) return;
		if (!this.#state) return;
		const opened = this.#state.daily.openedAt;
		const today = startOfLocalDay(new Date());
		if (!opened) {
			// Brand-new save (or pre-rollover save with empty openedAt) — stamp
			// today so subsequent loads have a reference point.
			this.#state.daily.openedAt = today.toISOString();
			this.markDirty();
			return;
		}
		const last = startOfLocalDay(new Date(opened));
		if (Number.isNaN(last.getTime())) {
			this.#state.daily.openedAt = today.toISOString();
			this.markDirty();
			return;
		}
		const msPerDay = 24 * 60 * 60 * 1000;
		const daysElapsed = Math.floor((today.getTime() - last.getTime()) / msPerDay);
		if (daysElapsed <= 0) return;
		const rng = this.makeRng();
		const result = advanceDay(rng, this.#state, today.toISOString(), daysElapsed);
		this.persistRng(rng);
		const dayWord = result.daysElapsed === 1 ? 'dawn' : 'dawns';
		this.log(
			'system',
			result.daysElapsed === 1
				? 'A new day breaks while you were away. The town stirs.'
				: `While you slept, ${result.daysElapsed} ${dayWord} passed. The town stirs.`
		);
		if (result.interest.gained > 0) {
			this.log(
				'reward',
				`Today's interest rate: ${result.interest.ratePct}%. You earn ${result.interest.gained} gold.`
			);
		}
		this.markDirty();
	}

	/** Begin a brand-new warrior in the given slot. Persists immediately. */
	async createNew(slotId: number, seed: WarriorSeed): Promise<void> {
		const state = newWarrior(seed);
		// Stamp `openedAt` so the next load doesn't see an empty string and
		// skip the rollover check. New warriors haven't missed any days yet.
		state.daily.openedAt = browser
			? startOfLocalDay(new Date()).toISOString()
			: new Date().toISOString();
		this.#hydrate(state, slotId);
		await this.flushSave();
	}

	/** Attempt to load the active slot pointer (or, if null, the first occupied slot). */
	async resumeLastPlayed(): Promise<boolean> {
		if (!browser) return false;
		this.#status = 'loading';
		try {
			const target = getActiveSlot();
			if (target !== null) {
				const state = await loadSlot(target);
				if (state) {
					this.#hydrate(state, target);
					this.#status = 'idle';
					return true;
				}
			}
			this.#status = 'idle';
			return false;
		} catch (err) {
			this.#error = err instanceof Error ? err.message : String(err);
			this.#status = 'error';
			return false;
		}
	}

	/** Load a specific slot. */
	async load(slotId: number): Promise<boolean> {
		this.#status = 'loading';
		try {
			const state = await loadSlot(slotId);
			if (!state) {
				this.#status = 'idle';
				return false;
			}
			this.#hydrate(state, slotId);
			this.#status = 'idle';
			return true;
		} catch (err) {
			this.#error = err instanceof Error ? err.message : String(err);
			this.#status = 'error';
			return false;
		}
	}

	/** Drop a save slot from disk. Clears the active store if it was the loaded slot. */
	async deleteSlot(slotId: number): Promise<void> {
		await deleteSlot(slotId);
		if (this.#slotId === slotId) {
			this.#state = null;
			this.#slotId = null;
			setActiveSlot(null);
		}
	}

	/** Replace the loaded state from an imported JSON blob. Persists into a target slot. */
	async importJson(slotId: number, json: string): Promise<void> {
		const state = importSave(json);
		this.#hydrate(state, slotId);
		await this.flushSave();
	}

	/** Stringify the loaded state for download. */
	exportJson(): string {
		if (!this.#state) throw new Error('No game loaded');
		return exportSave($state.snapshot(this.#state));
	}

	/**
	 * Push a log entry to the event feed (capped). Trips the autosave debouncer.
	 */
	log(kind: GameState['log'][number]['kind'], text: string): void {
		if (!this.#state) return;
		this.#state.log.push({ t: Date.now(), day: this.#state.daily.day, kind, text });
		if (this.#state.log.length > LOG_BUFFER_LIMIT) {
			this.#state.log.splice(0, this.#state.log.length - LOG_BUFFER_LIMIT);
		}
		this.markDirty();
	}

	/**
	 * Generic state mutator. The recipe lets you mutate the proxy directly without
	 * rebuilding nested objects. Returns nothing; the caller treats `state` as live.
	 */
	mutate(recipe: (s: GameState) => void): void {
		if (!this.#state) throw new Error('No game loaded');
		recipe(this.#state);
		this.markDirty();
	}

	/* ---------------------------------------------------------------- */
	/*                       Phase 4 — gameplay actions                  */
	/* ---------------------------------------------------------------- */

	/**
	 * Run one forest search. Returns the outcome envelope so the calling
	 * page can render flavor / encounter / no-turns UI without re-reading
	 * the store. Combat state is mutated on `state.world.combat`.
	 */
	searchForest(): ForestSearchOutcome {
		const s = this.requireState();
		const rng = this.makeRng();
		const outcome = searchForest(rng, s);
		this.persistRng(rng);
		this.applyEvents(
			outcome.kind === 'event' || outcome.kind === 'encounter' ? outcome.events : []
		);
		this.markDirty();
		return outcome;
	}

	/**
	 * Player presses Attack. If the round resolves the fight, gold/xp/death
	 * (or level-up, in master fights) are applied immediately and the
	 * resolution stays on `combat.resolved` until `dismissCombat()` is
	 * called. The returned envelope carries either a forest victory/defeat
	 * record or a master victory/defeat record, depending on `combat.context`.
	 */
	attack(): {
		events: CombatEvent[];
		resolved: 'victory' | 'defeat' | null;
		victory?: VictoryReward;
		defeat?: DefeatPenalty;
		masterVictory?: MasterVictory;
		masterDefeat?: MasterDefeat;
		dragonVictory?: DragonVictoryReward;
		dragonDefeat?: DragonDefeatPenalty;
		obsidianVictory?: ObsidianVictoryReward;
		obsidianDefeat?: ObsidianDefeatPenalty;
	} {
		const s = this.requireState();
		if (!s.world.combat) throw new Error('attack() with no active combat');
		const context = s.world.combat.context;
		const enemyName = s.world.combat.enemy.name;
		const rng = this.makeRng();
		const round = applyAttackRound(rng, s);
		this.applyEvents(round.events);

		let victory: VictoryReward | undefined;
		let defeat: DefeatPenalty | undefined;
		let masterVictory: MasterVictory | undefined;
		let masterDefeat: MasterDefeat | undefined;
		let dragonVictory: DragonVictoryReward | undefined;
		let dragonDefeat: DragonDefeatPenalty | undefined;
		let obsidianVictory: ObsidianVictoryReward | undefined;
		let obsidianDefeat: ObsidianDefeatPenalty | undefined;

		if (round.resolved === 'victory') {
			if (context === 'master') {
				masterVictory = handleMasterVictory(s);
				this.logMasterVictory(masterVictory);
			} else if (context === 'dragon') {
				dragonVictory = handleDragonVictory(s);
				this.logDragonVictory(dragonVictory);
				void this.recordDragonHof(s, 'dragon-slain').catch(() => {});
			} else if (context === 'obsidian') {
				obsidianVictory = handleObsidianVictory(s);
				this.logObsidianVictory(obsidianVictory);
				void this.recordDragonHof(s, 'obsidian-slain').catch(() => {});
			} else {
				victory = handleVictory(rng, s);
				this.logVictory(enemyName, victory);
			}
		} else if (round.resolved === 'defeat') {
			if (context === 'master') {
				masterDefeat = handleMasterDefeat(s);
				this.logMasterDefeat(masterDefeat);
			} else if (context === 'dragon') {
				dragonDefeat = handleDragonDefeat(s);
				this.logDragonDefeat(dragonDefeat);
				void this.recordDragonHof(s, 'died').catch(() => {});
			} else if (context === 'obsidian') {
				obsidianDefeat = handleObsidianDefeat(s);
				this.logObsidianDefeat(obsidianDefeat);
				void this.recordDragonHof(s, 'died').catch(() => {});
			} else {
				defeat = handleDefeat(s);
				this.logDefeat(defeat);
			}
		}
		this.persistRng(rng);
		this.markDirty();
		return {
			events: round.events,
			resolved: round.resolved,
			victory,
			defeat,
			masterVictory,
			masterDefeat,
			dragonVictory,
			dragonDefeat,
			obsidianVictory,
			obsidianDefeat
		};
	}

	/** Player tries to flee. 1-in-3 success per LotGD. Master + dragon fights refuse. */
	run(): {
		fled: boolean;
		events: CombatEvent[];
		resolved: 'defeat' | null;
		defeat?: DefeatPenalty;
		refused?: boolean;
	} {
		const s = this.requireState();
		if (!s.world.combat) throw new Error('run() with no active combat');
		if (s.world.combat.context === 'master') {
			this.log('system', 'Your pride prevents you from running from this fight!');
			return { fled: false, events: [], resolved: null, refused: true };
		}
		if (s.world.combat.context === 'dragon') {
			this.log('system', "The dragon's tail blocks the only exit. You must fight!");
			return { fled: false, events: [], resolved: null, refused: true };
		}
		if (s.world.combat.context === 'obsidian') {
			this.log('system', 'Her wing snaps across the cave mouth. There is no fleeing.');
			return { fled: false, events: [], resolved: null, refused: true };
		}
		const rng = this.makeRng();
		const { fled, result } = applyFlee(rng, s);
		this.applyEvents(result.events);
		let defeat: DefeatPenalty | undefined;
		if (result.resolved === 'defeat') {
			defeat = handleDefeat(s);
			this.logDefeat(defeat);
		}
		this.persistRng(rng);
		this.markDirty();
		return {
			fled,
			events: result.events,
			resolved: result.resolved === 'defeat' ? 'defeat' : null,
			defeat
		};
	}

	/** Acknowledge the post-fight summary and return to the search screen. */
	continueAfterFight(): void {
		const s = this.requireState();
		dismissCombat(s);
		this.markDirty();
	}

	/** Advance one full day (rest, revive, reset). */
	advanceDay(): NewDayResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const result = advanceDay(rng, s);
		this.persistRng(rng);
		this.log(
			'system',
			`Day ${result.day} dawns. ${result.revived ? 'You return from the grave.' : 'You feel rested.'}`
		);
		if (result.interest.suppressedReason === 'lazy') {
			this.log('system', "Today's interest rate: 0% — bankers reward only those who work for it.");
		} else if (result.interest.suppressedReason === 'capped') {
			this.log(
				'system',
				`Today's interest rate: 0% — the bank refuses to pay on accounts at or above ${formatGold(s.player.bank)} gold.`
			);
		} else if (result.interest.gained > 0) {
			this.log(
				'reward',
				`Today's interest rate: ${result.interest.ratePct}%. You earn ${result.interest.gained} gold.`
			);
		} else if (result.interest.gained < 0) {
			this.log(
				'danger',
				`Today's interest rate: ${result.interest.ratePct}%. You accrue ${-result.interest.gained} gold of debt.`
			);
		}
		this.markDirty();
		return result;
	}

	/* ---------------------------------------------------------------- */
	/*                       Phase 5 — town services                     */
	/* ---------------------------------------------------------------- */

	/** Bank: read-only view of balances, transfer fee, etc. */
	get bankView(): {
		gold: number;
		balance: number;
		transferFeePct: number;
	} | null {
		if (!this.#state) return null;
		return {
			gold: this.#state.player.gold,
			balance: this.#state.player.bank,
			transferFeePct: 5
		};
	}

	/** Deposit gold (passes through to engine; logs result). */
	deposit(amount: number): BankResult {
		const s = this.requireState();
		const result = depositGold(s, amount);
		if (result.ok) this.log('system', `You deposit ${result.moved} gold.`);
		this.markDirty();
		return result;
	}

	/** Withdraw gold. */
	withdraw(amount: number): BankResult {
		const s = this.requireState();
		const result = withdrawGold(s, amount);
		if (result.ok) this.log('system', `You withdraw ${result.moved} gold.`);
		this.markDirty();
		return result;
	}

	/** Healer quote (cost preview without spending). */
	healerQuote(): HealerQuote | null {
		if (!this.#state) return null;
		return quoteHealer(this.#state);
	}

	/** Pay the healer for `pct` percent healing (10..100). */
	payHealer(pct: number): HealResult {
		const s = this.requireState();
		const result = payHealer(s, pct);
		if (result.ok) {
			this.log(
				'reward',
				`The healer mends ${result.healed} HP for ${result.cost} gold (${result.pct}% potion).`
			);
		}
		this.markDirty();
		return result;
	}

	/** Inn quote (cost preview, both gold and bank-pay variants). */
	innQuote(): InnQuote | null {
		if (!this.#state) return null;
		return quoteInn(this.#state);
	}

	/** Rent an inn room — restores HP, locks once per day. */
	rentInnRoom(from: 'gold' | 'bank' = 'gold'): InnResult {
		const s = this.requireState();
		const result = rentInnRoom(s, from);
		if (result.ok) {
			this.log(
				'reward',
				`You sleep at the inn for ${result.cost} gold (${result.from}). HP restored.`
			);
		}
		this.markDirty();
		return result;
	}

	/** Pay the gypsy for a seance — small flavor message; pure cost. */
	buySeance(): SeanceResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const result = buySeance(rng, s);
		this.persistRng(rng);
		if (result.ok) {
			this.log('system', `You pay the gypsy ${result.cost} gold.`);
			this.log('system', result.whisper);
		}
		this.markDirty();
		return result;
	}

	/** Browse the weapon shop. */
	weaponShop(): { quote: GearQuote; rows: ShopRow[] } | null {
		if (!this.#state) return null;
		return browseWeaponShop(this.#state);
	}

	/** Browse the armor shop. */
	armorShop(): { quote: GearQuote; rows: ShopRow[] } | null {
		if (!this.#state) return null;
		return browseArmorShop(this.#state);
	}

	/** Buy a weapon by name (must appear in `weaponShop().rows`). */
	buyWeapon(name: string): BuyResult {
		const s = this.requireState();
		const result = buyWeapon(s, name);
		if (result.ok) {
			this.log(
				'reward',
				`You trade up to ${name}. Net cost ${result.netCost} gold (trade-in ${result.tradeIn}).`
			);
		}
		this.markDirty();
		return result;
	}

	/** Buy a piece of armor by name. */
	buyArmor(name: string): BuyResult {
		const s = this.requireState();
		const result = buyArmor(s, name);
		if (result.ok) {
			this.log(
				'reward',
				`You don the ${name}. Net cost ${result.netCost} gold (trade-in ${result.tradeIn}).`
			);
		}
		this.markDirty();
		return result;
	}

	/* ---------------------------------------------------------------- */
	/*                     Phase 6 — training & masters                  */
	/* ---------------------------------------------------------------- */

	/** Read-only gate so the training UI can render reasons / required XP. */
	masterGate(): ChallengeGate | null {
		if (!this.#state) return null;
		return canChallengeMaster(this.#state);
	}

	/** XP needed for the next master fight (Infinity if at the cap). */
	xpRequired(): number | null {
		if (!this.#state) return null;
		return xpRequiredFor(this.#state);
	}

	/** The current honorific, gendered. */
	currentTitle(): { rendered: string } | null {
		if (!this.#state) return null;
		return currentTitle(this.#state);
	}

	/**
	 * Walk into the training grounds. If the gate fails, no combat is
	 * started and the gate envelope is returned for UI rendering.
	 */
	challengeMaster(): { ok: true; masterName: string } | { ok: false; gate: ChallengeGate } {
		const s = this.requireState();
		const rng = this.makeRng();
		const result = startMasterFight(rng, s);
		this.persistRng(rng);
		if (!result.ok) return result;
		this.log('system', `You bow to ${result.master.name} and ready your weapon.`);
		this.markDirty();
		return { ok: true, masterName: result.master.name };
	}

	/* ---------------------------------------------------------------- */
	/*                  Phase 7 — inn services & flirts                  */
	/* ---------------------------------------------------------------- */

	get bartenderDrinkCost(): number {
		return BARTENDER_DRINK_COST;
	}

	get bartenderTipCost(): number {
		return BARTENDER_TIP_COST;
	}

	buyBartenderDrink(): BartenderResult {
		const s = this.requireState();
		const r = buyDrink(s);
		if (r.ok) {
			this.log(
				'reward',
				`You raise a tankard with Cedrik. (-${r.cost} gold, +${r.charmDelta} charm.)`
			);
		}
		this.markDirty();
		return r;
	}

	buyBartenderTip(): BartenderTipResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const r = buyTip(rng, s);
		this.persistRng(rng);
		if (r.ok) {
			this.log('flavor', r.tip);
		}
		this.markDirty();
		return r;
	}

	listenToSeth(): SongResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const r = listenToSeth(rng, s);
		this.persistRng(rng);
		if (r.ok) {
			const parts: string[] = [];
			if (r.atkDelta) parts.push(`+${r.atkDelta} attack`);
			if (r.defDelta) parts.push(`+${r.defDelta} defense`);
			if (r.maxHpDelta) parts.push(`+${r.maxHpDelta} max HP`);
			this.log(
				'reward',
				`Seth Able plays "${r.label}." ${parts.length ? parts.join(', ') + ' until dawn.' : ''}`
			);
		}
		this.markDirty();
		return r;
	}

	flirt(target: FlirtTarget): FlirtResult {
		const s = this.requireState();
		const r = flirtWith(s, target);
		if (r.ok && r.charmDelta > 0) {
			this.log('reward', `You share a moment with ${target}. (+${r.charmDelta} charm.)`);
		}
		this.markDirty();
		return r;
	}

	propose(target: FlirtTarget): ProposeResult {
		const s = this.requireState();
		const r = proposeMarriage(s, target, Date.now());
		if (r.ok) {
			this.log('reward', `You and ${target} are wed!`);
		}
		this.markDirty();
		return r;
	}

	/* ---------------------------------------------------------------- */
	/*                  Phase 8 — the Red Dragon endgame                 */
	/* ---------------------------------------------------------------- */

	/** Read-only gate so the dragon UI can render reasons. */
	dragonGate(): DragonGate | null {
		if (!this.#state) return null;
		return canChallengeDragon(this.#state);
	}

	/** Walk into the cave. Locks the daily quota and starts combat. */
	challengeDragon(): { ok: true } | { ok: false; gate: DragonGate } {
		const s = this.requireState();
		const rng = this.makeRng();
		const result = startDragonFight(rng, s);
		this.persistRng(rng);
		if (!result.ok) return result;
		this.log('system', 'You round the corner and the Red Dragon rears up before you!');
		this.markDirty();
		return { ok: true };
	}

	/* ---------------------------------------------------------------- */
	/*                Phase 9 — Mate's Revenge questline                  */
	/* ---------------------------------------------------------------- */

	/** Read-only snapshot of overall plot-point progress. */
	plotProgress(): { acquired: number; total: number } | null {
		if (!this.#state) return null;
		return plotProgress(this.#state);
	}

	/** Has the player gathered every required plot point? */
	obsidianReady(): boolean {
		if (!this.#state) return false;
		return isObsidianReady(this.#state);
	}

	/** Read-only gate for the Obsidian Dragon page. */
	obsidianGate(): ObsidianGate | null {
		if (!this.#state) return null;
		return canChallengeObsidian(this.#state);
	}

	/** Walk to the smithy. Forges the Old King's Blade if eligible. */
	visitSmith(): ForgeResult {
		const s = this.requireState();
		const r = forgeBlade(s);
		if (r.ok) {
			this.log(
				'reward',
				`The smith of the Heartforge fuses Ember Scale with True Name. You walk out with ${r.plotDrop.name}.`
			);
		}
		this.markDirty();
		return r;
	}

	/* ---------------------------------------------------------------- */
	/*                Phase 10 — IGMs (Pawn Shop)                        */
	/* ---------------------------------------------------------------- */

	/**
	 * Ensure today's pawn inventory is rolled. Idempotent within a day;
	 * call once on entry to the route. Pure-read `pawnShopView` then
	 * derives a stable snapshot for $derived bindings.
	 */
	ensurePawnInventory(): void {
		if (!this.#state) return;
		const rng = this.makeRng();
		ensureDailyInventory(rng, this.#state);
		this.persistRng(rng);
		this.markDirty();
	}

	pawnShopView(): PawnView | null {
		if (!this.#state) return null;
		return browsePawnShop(this.#state);
	}

	pawnSellGems(count: number): SellGemsResult {
		const s = this.requireState();
		const r = sellGems(s, count);
		if (r.ok) {
			this.log(
				'reward',
				`You hand over ${r.sold} gem${r.sold === 1 ? '' : 's'} for ${r.gold} gold.`
			);
		}
		this.markDirty();
		return r;
	}

	pawnBuy(name: string): PawnBuyResult {
		const s = this.requireState();
		const r = buyFromPawn(s, name);
		if (r.ok) {
			this.log(
				'reward',
				`The pawn broker hands you ${name}. Net cost ${r.netCost} gold (trade-in ${r.tradeIn}).`
			);
		}
		this.markDirty();
		return r;
	}

	useOuthouse(): OuthouseResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const r = useOuthouse(rng, s);
		this.persistRng(rng);
		if (r.ok) this.applyEvents(r.outcome.events);
		this.markDirty();
		return r;
	}

	/* --- LORD Cavern --- */

	cavernGate(): CavernGate | null {
		if (!this.#state) return null;
		return canEnterCavern(this.#state);
	}

	cavernFightsRemaining(): number {
		if (!this.#state) return 0;
		return cavernFightsRemaining(this.#state);
	}

	cavernSubAreaUsed(id: SubAreaId): boolean {
		if (!this.#state) return true;
		return subAreaUsedToday(this.#state, id);
	}

	searchCavern(): CavernSearchOutcome {
		const s = this.requireState();
		const rng = this.makeRng();
		const result = searchCavern(rng, s);
		this.persistRng(rng);
		if (result.kind === 'encounter') this.applyEvents(result.events);
		this.markDirty();
		return result;
	}

	visitOldMagician(): SubAreaResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const r = visitOldMagician(rng, s);
		this.persistRng(rng);
		this.applyEvents(r.events);
		this.markDirty();
		return r;
	}

	drinkWaterfall(): SubAreaResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const r = drinkWaterfall(rng, s);
		this.persistRng(rng);
		this.applyEvents(r.events);
		this.markDirty();
		return r;
	}

	mineDiamonds(): SubAreaResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const r = mineDiamonds(rng, s);
		this.persistRng(rng);
		this.applyEvents(r.events);
		this.markDirty();
		return r;
	}

	/* --- Cavern Women (mature-gated) --- */

	cavernWomenGate(adultUnlocked: boolean): CavernWomenGate {
		if (!this.#state) return { ok: false, reason: 'consent-required' };
		return canVisitCavernWomen(this.#state, adultUnlocked);
	}

	visitCavernWomen(adultUnlocked: boolean): CavernWomenVisitResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const r = visitCavernWomen(rng, s, adultUnlocked);
		this.persistRng(rng);
		if (r.ok) this.applyEvents(r.events);
		this.markDirty();
		return r;
	}

	/* --- Healer: STD cure --- */

	cureStdCost(): number {
		const s = this.requireState();
		return cureStdCost(s);
	}

	cureStds(): CureStdResult {
		const s = this.requireState();
		const r = cureStds(s);
		if (r.ok) {
			this.applyEvents([
				{
					kind: 'reward',
					text: `The healer burns sage and you sweat through the night. ${r.cleared.join(', ')} cleared (-${r.cost} gold).`
				}
			]);
		}
		this.markDirty();
		return r;
	}

	/* --- Marriage-night vignette (mature-gated) --- */

	consummateMarriage(adultUnlocked: boolean): MarriageNightResult {
		const s = this.requireState();
		const r = consummateMarriage(s, adultUnlocked);
		if (r.ok) this.applyEvents(r.events);
		this.markDirty();
		return r;
	}

	/* --- Violet's Cottage --- */

	violetView(): CottageView | null {
		if (!this.#state) return null;
		return violetCottageView(this.#state);
	}

	visitViolet(): VioletVisitResult {
		const s = this.requireState();
		const r = visitVioletCottage(s);
		if (r.ok) this.applyEvents(r.events);
		this.markDirty();
		return r;
	}

	giveVioletGift(id: VioletGiftId): GiftResult {
		const s = this.requireState();
		const r = giveGift(s, id);
		if (r.ok) this.applyEvents(r.events);
		this.markDirty();
		return r;
	}

	proposeToViolet(): VioletProposeResult {
		const s = this.requireState();
		const r = proposeToViolet(s, Date.now());
		if (r.ok) {
			this.log('reward', 'You ask Violet for her hand. She says yes.');
		}
		this.markDirty();
		return r;
	}

	/* --- Barak's House --- */

	barakView(): BarakView | null {
		if (!this.#state) return null;
		return barakHouseView(this.#state);
	}

	visitBarak(): BarakVisitResult {
		const s = this.requireState();
		const r = visitBarak(s);
		if (r.ok) this.applyEvents(r.events);
		this.markDirty();
		return r;
	}

	playBarakCards(): CardResult {
		const s = this.requireState();
		const rng = this.makeRng();
		const r = playCards(rng, s);
		this.persistRng(rng);
		if (r.ok) this.applyEvents(r.events);
		this.markDirty();
		return r;
	}

	proposeToBarak(): BarakProposeResult {
		const s = this.requireState();
		const r = proposeToBarak(s, Date.now());
		if (r.ok) {
			this.log('reward', "Barak tilts his head, then nods. 'Aye. Yes.'");
		}
		this.markDirty();
		return r;
	}

	/** Begin the fight with the Obsidian Dragon. */
	challengeObsidian(): { ok: true } | { ok: false; gate: ObsidianGate } {
		const s = this.requireState();
		const rng = this.makeRng();
		const result = startObsidianFight(rng, s);
		this.persistRng(rng);
		if (!result.ok) return result;
		this.log('system', 'The Obsidian Dragon coils up from the basalt with a sound like grief.');
		this.markDirty();
		return { ok: true };
	}

	/* ---------------------------------------------------------------- */
	/*                          Internal helpers                        */
	/* ---------------------------------------------------------------- */

	private requireState(): GameState {
		if (!this.#state) throw new Error('No game loaded');
		return this.#state;
	}

	private makeRng() {
		const s = this.requireState();
		return createRng(s.world.rngState);
	}

	private persistRng(rng: ReturnType<typeof createRng>): void {
		const s = this.requireState();
		s.world.rngState = rng.getState();
	}

	private applyEvents(events: CombatEvent[]): void {
		for (const ev of events) this.log(ev.kind, ev.text);
	}

	private logVictory(name: string, reward: VictoryReward): void {
		this.log('reward', `You have slain ${name}!`);
		if (reward.gold > 0) this.log('reward', `You receive ${reward.gold} gold.`);
		if (reward.xp > 0) this.log('reward', `You receive ${reward.xp} experience.`);
		if (reward.gem) this.log('reward', 'You find a gem!');
		if (reward.flawlessExtraTurn) this.log('reward', 'Flawless fight! You receive an extra turn.');
	}

	private logDefeat(defeat: DefeatPenalty): void {
		this.log('danger', 'You have been slain!');
		this.log('danger', `You lost ${defeat.goldLost} gold and ${defeat.xpLost} experience.`);
		this.log('system', 'You may begin fighting again tomorrow.');
	}

	private logMasterVictory(v: MasterVictory): void {
		this.log('reward', `You have defeated ${v.masterName}!`);
		this.log('reward', `You advance to level ${v.levelUp.newLevel}!`);
		this.log(
			'reward',
			`+${v.levelUp.maxHpDelta} max HP, +${v.levelUp.attackDelta} attack, +${v.levelUp.defenseDelta} defense.`
		);
		if (v.levelUp.classSkillDelta > 0) {
			this.log('reward', `You earn a skill point in ${v.levelUp.classSkillName}.`);
		} else if (v.levelUp.classSkillCapped) {
			this.log('system', `Your ${v.levelUp.classSkillName} mastery is already at the cap.`);
		}
	}

	private logMasterDefeat(d: MasterDefeat): void {
		this.log('danger', `${d.masterName} bests you. You slink out to boisterous guffaws.`);
		this.log('system', 'You may try again tomorrow.');
	}

	private logDragonVictory(v: DragonVictoryReward): void {
		this.log('reward', 'You have slain the Red Dragon!');
		if (v.flawless) this.log('reward', 'A flawless victory! +150 gold, +1 gem.');
		this.log(
			'reward',
			`+${v.charmDelta} charm. You begin a new life with ${v.goldRestart} gold${v.gemBonus ? ` and +${v.gemBonus} gem${v.gemBonus > 1 ? 's' : ''}` : ''}.`
		);
		this.log(
			'system',
			`Your title rises with each kill. You have slain the Red Dragon ${v.dragonKills} time${v.dragonKills === 1 ? '' : 's'}.`
		);
	}

	private logDragonDefeat(d: DragonDefeatPenalty): void {
		this.log('danger', 'The Red Dragon has slain you!');
		if (d.goldLost > 0) this.log('danger', `You lost ${d.goldLost} gold from your purse.`);
		this.log('system', 'You may rise again at the next dawn.');
	}

	private logObsidianVictory(v: ObsidianVictoryReward): void {
		this.log('reward', 'You have slain the Obsidian Dragon!');
		this.log('reward', `+${v.charmDelta} charm.`);
		if (v.flawless) this.log('reward', 'A flawless victory.');
		this.log('system', "The mate's revenge ends here. Your name is carved into the cliff.");
	}

	private logObsidianDefeat(d: ObsidianDefeatPenalty): void {
		this.log('danger', 'The Obsidian Dragon has slain you!');
		if (d.goldLost > 0) this.log('danger', `You lost ${d.goldLost} gold from your purse.`);
		this.log('system', 'You may rise again at the next dawn.');
	}

	private async recordDragonHof(
		state: GameState,
		cause: 'dragon-slain' | 'obsidian-slain' | 'died'
	): Promise<void> {
		const entry: HofEntry = {
			id: newId(),
			warriorName: state.player.name,
			className: state.player.className,
			race: state.player.race,
			level: state.player.level,
			dragonKills: state.player.dragonKills,
			obsidianDefeated: state.quest.obsidianDefeated,
			day: state.daily.day,
			gold: state.player.gold,
			endedAt: Date.now(),
			cause
		};
		await recordHofEntry(entry);
	}

	/** Mark the state as needing a save soon. Debounced. */
	markDirty(): void {
		this.#dirty = true;
		if (!browser) return;
		if (this.#saveTimer !== null) clearTimeout(this.#saveTimer);
		this.#saveTimer = setTimeout(() => {
			void this.flushSave();
		}, AUTOSAVE_DEBOUNCE_MS);
	}

	/** Force an immediate save (bypasses debounce). */
	async flushSave(): Promise<void> {
		if (this.#saveTimer !== null) {
			clearTimeout(this.#saveTimer);
			this.#saveTimer = null;
		}
		if (!this.#state || this.#slotId === null) return;
		this.#status = 'saving';
		try {
			await saveSlot(this.#slotId, $state.snapshot(this.#state));
			this.#dirty = false;
			this.#status = 'idle';
		} catch (err) {
			this.#error = err instanceof Error ? err.message : String(err);
			this.#status = 'error';
		}
	}
}

export const game = new GameStore();

/**
 * Truncate a Date to local midnight. Used by the real-world day-rollover
 * check on save load — we compare *calendar* days, not 24-hour intervals,
 * so a 23:55 → 00:05 transition counts as a day boundary.
 */
function startOfLocalDay(d: Date): Date {
	return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
