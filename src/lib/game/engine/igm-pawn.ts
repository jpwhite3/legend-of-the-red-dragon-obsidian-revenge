/**
 * Phase 10 IGM — The Pawn Shop.
 *
 * Sit between the proper weapon/armor shops and the player's purse:
 *   - Sell gems for a flat 25 gold each (vs. the bank's lossy approach).
 *   - Buy used weapons or armor from a daily-rotating inventory of three
 *     items above the player's current tier, priced at 60% of new. The
 *     player still gets the regular 75% trade-in on their old gear, so
 *     the pawn shop is a discount route to higher-tier kit.
 *
 * The buyback inventory is generated once per game-day from a seed
 * derived from the day's RNG state and persisted on `state.igm.pawnShop`
 * so repeated visits in the same day show the same items.
 */
import { ARMOR, WEAPONS, weaponsAtTier, armorAtTier, itemBonus, type Item } from '$lib/content';
import { ARMOR_PRICES, TRADE_IN_RATE, WEAPON_PRICES, MAX_LEVEL } from '../constants';
import type { Rng } from '../rng';
import type { GameState, PawnRow } from '../schema';

/** Flat per-gem buyback rate. */
export const PAWN_GEM_PRICE = 25;
/** Discount on used items. */
export const PAWN_PRICE_FACTOR = 0.6;
/** Number of items in the daily buyback rotation. */
export const PAWN_INVENTORY_SIZE = 3;

/* -------------------------------------------------------------------------- */
/*                            Daily inventory roll                            */
/* -------------------------------------------------------------------------- */

/**
 * Build a fresh buyback inventory for the current game-day. The pool of
 * candidates is "any item one to three tiers above the player's current
 * tier in either gear slot, capped to the level cap." If the player is
 * already at the cap we fall back to top-tier items.
 */
function rollBuyback(rng: Rng, state: GameState): PawnRow[] {
	const minWeaponTier = Math.min(MAX_LEVEL, state.player.weaponTier + 1);
	const minArmorTier = Math.min(MAX_LEVEL, state.player.armorTier + 1);
	const maxWeaponTier = Math.min(MAX_LEVEL, minWeaponTier + 2);
	const maxArmorTier = Math.min(MAX_LEVEL, minArmorTier + 2);

	const weaponPool: Item[] = [];
	for (let t = minWeaponTier; t <= maxWeaponTier; t++) {
		weaponPool.push(...weaponsAtTier(t));
	}
	const armorPool: Item[] = [];
	for (let t = minArmorTier; t <= maxArmorTier; t++) {
		armorPool.push(...armorAtTier(t));
	}

	const out: PawnRow[] = [];
	const slots = [
		'weapon' as const,
		'armor' as const,
		rng.next() < 0.5 ? ('weapon' as const) : ('armor' as const)
	];
	for (const kind of slots) {
		const pool = kind === 'weapon' ? weaponPool : armorPool;
		if (pool.length === 0) continue;
		const item = rng.pick(pool);
		out.push({
			kind,
			name: item.name,
			tier: item.tier,
			price: Math.round(item.price * PAWN_PRICE_FACTOR)
		});
	}
	return out;
}

/**
 * Get today's rotating inventory, regenerating it if the stored slice
 * is from a previous day. Mutates `state.igm.pawnShop` to persist the
 * fresh roll.
 */
export function ensureDailyInventory(rng: Rng, state: GameState): PawnRow[] {
	const slice = state.igm.pawnShop;
	if (slice.rotatedOnDay !== state.daily.day || slice.buyback.length === 0) {
		slice.buyback = rollBuyback(rng, state);
		slice.rotatedOnDay = state.daily.day;
	}
	return slice.buyback;
}

/* -------------------------------------------------------------------------- */
/*                               Browse                                       */
/* -------------------------------------------------------------------------- */

export type PawnQuoteRow = {
	row: PawnRow;
	netCost: number;
	affordable: boolean;
	currentlyEquipped: boolean;
};

export type PawnView = {
	gems: number;
	gold: number;
	gemPrice: number;
	weaponTradeIn: number;
	armorTradeIn: number;
	rows: PawnQuoteRow[];
};

/**
 * Read-only snapshot for the UI. The caller is expected to have rolled
 * today's inventory (via `ensureDailyInventory`) on route entry — this
 * function is reactive-safe and does not mutate state on its own.
 */
export function browsePawnShop(state: GameState): PawnView {
	const inv = state.igm.pawnShop.buyback;
	const weaponTradeIn = Math.round(priceAtTier('weapon', state.player.weaponTier) * TRADE_IN_RATE);
	const armorTradeIn = Math.round(priceAtTier('armor', state.player.armorTier) * TRADE_IN_RATE);
	const rows: PawnQuoteRow[] = inv.map((row) => {
		const tradeIn = row.kind === 'weapon' ? weaponTradeIn : armorTradeIn;
		const netCost = Math.max(0, row.price - tradeIn);
		const equippedName = row.kind === 'weapon' ? state.player.weaponName : state.player.armorName;
		return {
			row,
			netCost,
			affordable: state.player.gold >= netCost,
			currentlyEquipped: row.name === equippedName
		};
	});
	return {
		gems: state.player.gems,
		gold: state.player.gold,
		gemPrice: PAWN_GEM_PRICE,
		weaponTradeIn,
		armorTradeIn,
		rows
	};
}

/* -------------------------------------------------------------------------- */
/*                             Sell gems                                      */
/* -------------------------------------------------------------------------- */

export type SellGemsResult =
	| { ok: true; sold: number; gold: number }
	| { ok: false; reason: 'no-gems' | 'invalid-amount' };

export function sellGems(state: GameState, count: number): SellGemsResult {
	if (!Number.isInteger(count) || count <= 0) {
		return { ok: false, reason: 'invalid-amount' };
	}
	if (state.player.gems < count) return { ok: false, reason: 'no-gems' };
	const gold = count * PAWN_GEM_PRICE;
	state.player.gems -= count;
	state.player.gold += gold;
	state.igm.pawnShop.soldToday += count;
	return { ok: true, sold: count, gold };
}

/* -------------------------------------------------------------------------- */
/*                          Buy used items                                    */
/* -------------------------------------------------------------------------- */

export type PawnBuyResult =
	| {
			ok: true;
			netCost: number;
			tradeIn: number;
			oldTier: number;
			newTier: number;
			bonusDelta: number;
	  }
	| {
			ok: false;
			reason:
				| 'unknown-item'
				| 'not-in-inventory'
				| 'not-enough-gold'
				| 'tier-too-high'
				| 'already-equipped'
				| 'would-downgrade';
			netCost: number;
	  };

/**
 * Buy an item out of the pawn shop's daily rotation. Behaves like the
 * regular shops: trade-in 75% of the player's current gear, pay the net
 * difference, and remove the item from today's rotation.
 */
export function buyFromPawn(state: GameState, name: string): PawnBuyResult {
	const slice = state.igm.pawnShop;
	const idx = slice.buyback.findIndex((r) => r.name === name);
	if (idx === -1) return { ok: false, reason: 'not-in-inventory', netCost: 0 };
	const row = slice.buyback[idx]!;
	const item = findItem(row.kind, name);
	if (!item) return { ok: false, reason: 'unknown-item', netCost: 0 };

	const equippedName = row.kind === 'weapon' ? state.player.weaponName : state.player.armorName;
	if (item.name === equippedName) {
		return { ok: false, reason: 'already-equipped', netCost: 0 };
	}
	if (item.tier > state.player.level) {
		return { ok: false, reason: 'tier-too-high', netCost: row.price };
	}

	const oldTier = row.kind === 'weapon' ? state.player.weaponTier : state.player.armorTier;
	const oldPrice = priceAtTier(row.kind, oldTier);
	const tradeIn = Math.round(oldPrice * TRADE_IN_RATE);
	const netCost = Math.max(0, row.price - tradeIn);
	const oldBonus = currentItemBonus(state, row.kind);
	const newBonus = itemBonus(item);
	const bonusDelta = newBonus - oldBonus;
	if (bonusDelta < 0) {
		return { ok: false, reason: 'would-downgrade', netCost };
	}
	if (state.player.gold < netCost) {
		return { ok: false, reason: 'not-enough-gold', netCost };
	}
	state.player.gold -= netCost;
	if (row.kind === 'weapon') {
		state.player.attack += bonusDelta;
		state.player.weaponTier = item.tier;
		state.player.weaponName = item.name;
	} else {
		state.player.defense += bonusDelta;
		state.player.armorTier = item.tier;
		state.player.armorName = item.name;
	}
	slice.buyback.splice(idx, 1);
	return { ok: true, netCost, tradeIn, oldTier, newTier: item.tier, bonusDelta };
}

/* -------------------------------------------------------------------------- */
/*                            Internal helpers                                */
/* -------------------------------------------------------------------------- */

function priceAtTier(kind: 'weapon' | 'armor', tier: number): number {
	const table = kind === 'weapon' ? WEAPON_PRICES : ARMOR_PRICES;
	if (tier <= 0) return 0;
	if (tier >= table.length) return table[table.length - 1]!;
	return table[tier]!;
}

function findItem(kind: 'weapon' | 'armor', name: string): Item | undefined {
	const list = kind === 'weapon' ? WEAPONS : ARMOR;
	return list.find((i) => i.name === name);
}

/**
 * Look up the bonus value the player's currently equipped item grants.
 * Falls back to the legacy tier value when the item isn't in the table
 * (e.g. starting "Fists" / "T-Shirt") so brand-new warriors land on 0.
 */
function currentItemBonus(state: GameState, kind: 'weapon' | 'armor'): number {
	const name = kind === 'weapon' ? state.player.weaponName : state.player.armorName;
	const item = findItem(kind, name);
	if (item) return itemBonus(item);
	return kind === 'weapon' ? state.player.weaponTier : state.player.armorTier;
}
