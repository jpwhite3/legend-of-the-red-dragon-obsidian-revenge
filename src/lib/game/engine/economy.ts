/**
 * Pure reducers for town economic services: bank, healer, gypsy, inn, weapon
 * shop, armor shop. All formulas mirror Legend-of-the-Green-Dragon canon
 * (see `bank.php`, `healer.php`, `inn_room.php`, `weapons.php`, `armor.php`,
 * `gypsy.php`, and `newday.php` under `reference/legend-of-the-green-dragon/`).
 *
 * Reducers mutate the passed-in `GameState` directly. All return small
 * envelopes describing what happened so the calling layer can log it.
 *
 * IMPORTANT: never call these outside the `game` store; they take an Rng
 * for any random rolls (gypsy flavor, bank interest rate) so we can keep
 * gameplay deterministic given the seed in `state.world.rngState`.
 */
import {
	ARMOR_PRICES,
	BANK_INTEREST_CAP,
	BANK_INTEREST_MAX_PCT,
	BANK_INTEREST_MIN_PCT,
	BANK_INTEREST_TURN_GATE,
	BANK_TRANSFER_FEE,
	gypsySeanceCost,
	healerFullHealCost,
	innRoomCost,
	TRADE_IN_RATE,
	WEAPON_PRICES
} from '../constants';
import {
	ARMOR,
	armorAtTier,
	itemBonus,
	WEAPONS,
	weaponsAtTier,
	type Item
} from '$lib/content';
import type { Rng } from '../rng';
import type { GameState } from '../schema';

/* -------------------------------------------------------------------------- */
/*                                   Bank                                     */
/* -------------------------------------------------------------------------- */

export type BankResult =
	| { ok: true; moved: number; balance: number; gold: number }
	| { ok: false; reason: 'no-gold' | 'no-balance' | 'invalid-amount' };

/**
 * Deposit gold into the bank. `amount` is clamped to the on-hand gold;
 * passing 0 deposits everything (matches LotGD's `bank.php` behaviour).
 */
export function depositGold(state: GameState, amount: number): BankResult {
	if (amount < 0 || !Number.isFinite(amount)) return { ok: false, reason: 'invalid-amount' };
	if (state.player.gold <= 0) return { ok: false, reason: 'no-gold' };
	const moved = amount === 0 ? state.player.gold : Math.min(Math.floor(amount), state.player.gold);
	state.player.gold -= moved;
	state.player.bank += moved;
	return { ok: true, moved, balance: state.player.bank, gold: state.player.gold };
}

/**
 * Withdraw gold from the bank. `amount` is clamped to the balance; passing
 * 0 withdraws the full balance.
 */
export function withdrawGold(state: GameState, amount: number): BankResult {
	if (amount < 0 || !Number.isFinite(amount)) return { ok: false, reason: 'invalid-amount' };
	if (state.player.bank <= 0) return { ok: false, reason: 'no-balance' };
	const moved = amount === 0 ? state.player.bank : Math.min(Math.floor(amount), state.player.bank);
	state.player.bank -= moved;
	state.player.gold += moved;
	return { ok: true, moved, balance: state.player.bank, gold: state.player.gold };
}

export type InterestResult = {
	ratePct: number;
	gained: number;
	suppressedReason: 'lazy' | 'capped' | null;
};

/**
 * Apply daily bank interest. Mirrors LotGD `newday.php` interest block:
 *   - if turns remaining > 4 and balance >= 0 -> 0% (penalty for not playing)
 *   - if balance >= BANK_INTEREST_CAP        -> 0% (solvency cap)
 *   - else random integer percent in [MIN, MAX], applied to balance.
 *
 * Should be called once per game-day from `advanceDay`. The reducer guards
 * against a double-apply via `daily.bankInterestApplied`.
 */
export function applyDailyInterest(rng: Rng, state: GameState): InterestResult {
	if (state.daily.bankInterestApplied) {
		return { ratePct: 0, gained: 0, suppressedReason: null };
	}
	state.daily.bankInterestApplied = true;

	if (state.daily.turns > BANK_INTEREST_TURN_GATE && state.player.bank >= 0) {
		return { ratePct: 0, gained: 0, suppressedReason: 'lazy' };
	}
	if (state.player.bank >= BANK_INTEREST_CAP) {
		return { ratePct: 0, gained: 0, suppressedReason: 'capped' };
	}

	const ratePct = rng.int(BANK_INTEREST_MIN_PCT, BANK_INTEREST_MAX_PCT);
	const gained = Math.trunc((state.player.bank * ratePct) / 100);
	state.player.bank += gained;
	return { ratePct, gained, suppressedReason: null };
}

/* -------------------------------------------------------------------------- */
/*                                  Healer                                    */
/* -------------------------------------------------------------------------- */

export type HealerQuote = {
	full: number;
	/** Cost for a partial heal at `pct` percent (10..90). */
	partial: (pct: number) => number;
};

/** Quote-only helper: never mutates state. Useful for shop UI. */
export function quoteHealer(state: GameState): HealerQuote {
	const full = healerFullHealCost(state.player.level, state.player.hp, state.player.maxHp);
	return {
		full,
		partial(pct) {
			return Math.round((pct * full) / 100);
		}
	};
}

export type HealResult =
	| { ok: true; healed: number; cost: number; pct: number }
	| { ok: false; reason: 'full-hp' | 'not-enough-gold' | 'invalid-pct'; cost: number };

/**
 * Pay the healer to restore HP. `pct` must be in [10, 100] in steps of 10
 * (matches LotGD's healer button matrix: 10/20/.../90/100).
 */
export function payHealer(state: GameState, pct: number): HealResult {
	if (state.player.hp >= state.player.maxHp) return { ok: false, reason: 'full-hp', cost: 0 };
	if (!Number.isInteger(pct) || pct < 10 || pct > 100 || pct % 10 !== 0) {
		return { ok: false, reason: 'invalid-pct', cost: 0 };
	}
	const quote = quoteHealer(state);
	const cost = quote.partial(pct);
	if (state.player.gold < cost) return { ok: false, reason: 'not-enough-gold', cost };
	const missing = state.player.maxHp - state.player.hp;
	const healed = Math.round((missing * pct) / 100);
	state.player.gold -= cost;
	state.player.hp = Math.min(state.player.maxHp, state.player.hp + healed);
	state.daily.healerVisits += 1;
	return { ok: true, healed, cost, pct };
}

/* -------------------------------------------------------------------------- */
/*                                   Gypsy                                    */
/* -------------------------------------------------------------------------- */

const SHADE_WHISPERS: readonly string[] = [
	'A pale woman in a wedding gown weeps soundlessly: "He never came home from the cave..."',
	'An old soldier coughs once, then says, "Beware the second dragon. It learns from its dead mate."',
	'A child whispers: "The town that forgot the sage will burn."',
	'A cracked voice rasps, "The Heartforge sleeps beneath the willow."',
	'A merchant grumbles, "Trust the bartender. Distrust the smiles."',
	'An armored figure offers a single word: "Patience."',
	'The shade of a thief grins. "There is more than one cottage in these woods."',
	'A drowned voice gurgles: "Below the outhouse... below the outhouse..."',
	'A queen in tattered silk hisses, "Charm her. Then ride her shadow into the cave."',
	'A blind seer says only, "Count your dragons before you boast of them."'
];

export type SeanceResult =
	| { ok: true; cost: number; whisper: string }
	| { ok: false; reason: 'not-enough-gold' | 'used-today'; cost: number };

/** Pay the gypsy for a brief seance. Single-line flavor message; no XP. */
export const GYPSY_SEANCES_PER_DAY = 1;

export function buySeance(rng: Rng, state: GameState): SeanceResult {
	const cost = gypsySeanceCost(state.player.level);
	// The UI already advertised the seance as once-per-day, but the engine
	// never enforced it — fix that here.
	if (state.daily.gypsySeancesToday >= GYPSY_SEANCES_PER_DAY) {
		return { ok: false, reason: 'used-today', cost };
	}
	if (state.player.gold < cost) return { ok: false, reason: 'not-enough-gold', cost };
	state.player.gold -= cost;
	state.daily.gypsySeancesToday += 1;
	const whisper = rng.pick(SHADE_WHISPERS);
	return { ok: true, cost, whisper };
}

/* -------------------------------------------------------------------------- */
/*                                    Inn                                     */
/* -------------------------------------------------------------------------- */

export type InnQuote = {
	gold: number;
	bank: number;
};

export function quoteInn(state: GameState): InnQuote {
	const gold = innRoomCost(state.player.level);
	const bank = gold + Math.round(gold * BANK_TRANSFER_FEE);
	return { gold, bank };
}

export type InnResult =
	| { ok: true; cost: number; from: 'gold' | 'bank' }
	| { ok: false; reason: 'already-rented' | 'not-enough-gold' | 'not-enough-bank'; cost: number };

/**
 * Rent a room for the night. Restores HP to max. Once per game-day.
 * `from` chooses the funding source — bank pay carries a 5% surcharge.
 */
export function rentInnRoom(state: GameState, from: 'gold' | 'bank'): InnResult {
	const quote = quoteInn(state);
	const cost = from === 'bank' ? quote.bank : quote.gold;
	if (state.daily.innRented) {
		return { ok: false, reason: 'already-rented', cost };
	}
	if (from === 'gold' && state.player.gold < cost) {
		return { ok: false, reason: 'not-enough-gold', cost };
	}
	if (from === 'bank' && state.player.bank < cost) {
		return { ok: false, reason: 'not-enough-bank', cost };
	}
	if (from === 'bank') state.player.bank -= cost;
	else state.player.gold -= cost;
	state.player.hp = state.player.maxHp;
	state.daily.innRented = true;
	return { ok: true, cost, from };
}

/* -------------------------------------------------------------------------- */
/*                                Weapon shop                                 */
/* -------------------------------------------------------------------------- */

export type GearQuote = {
	currentTier: number;
	currentName: string;
	currentPrice: number;
	tradeIn: number;
	/** Current bonus (attack or defense) from the equipped item. */
	currentBonus: number;
};

export type ShopRow = {
	item: Item;
	netCost: number;
	affordable: boolean;
	currentlyEquipped: boolean;
	/** Bonus delta from the player's currently equipped item; can be negative. */
	bonusDelta: number;
};

/**
 * Returns every weapon at tier <= player.level, plus its net cost after
 * applying the player's trade-in. The shop UI consumes this directly.
 */
export function browseWeaponShop(state: GameState): {
	quote: GearQuote;
	rows: ShopRow[];
} {
	const tier = state.player.weaponTier;
	const currentPrice = priceAtTier('weapon', tier);
	const tradeIn = Math.round(currentPrice * TRADE_IN_RATE);
	const currentBonus = currentItemBonus(state, 'weapon');
	const quote: GearQuote = {
		currentTier: tier,
		currentName: state.player.weaponName,
		currentPrice,
		tradeIn,
		currentBonus
	};
	const rows: ShopRow[] = [];
	for (let t = 1; t <= state.player.level; t++) {
		for (const item of weaponsAtTier(t)) {
			const netCost = Math.max(0, item.price - tradeIn);
			rows.push({
				item,
				netCost,
				affordable: state.player.gold >= netCost,
				currentlyEquipped: item.name === state.player.weaponName,
				bonusDelta: itemBonus(item) - currentBonus
			});
		}
	}
	return { quote, rows };
}

export function browseArmorShop(state: GameState): {
	quote: GearQuote;
	rows: ShopRow[];
} {
	const tier = state.player.armorTier;
	const currentPrice = priceAtTier('armor', tier);
	const tradeIn = Math.round(currentPrice * TRADE_IN_RATE);
	const currentBonus = currentItemBonus(state, 'armor');
	const quote: GearQuote = {
		currentTier: tier,
		currentName: state.player.armorName,
		currentPrice,
		tradeIn,
		currentBonus
	};
	const rows: ShopRow[] = [];
	for (let t = 1; t <= state.player.level; t++) {
		for (const item of armorAtTier(t)) {
			const netCost = Math.max(0, item.price - tradeIn);
			rows.push({
				item,
				netCost,
				affordable: state.player.gold >= netCost,
				currentlyEquipped: item.name === state.player.armorName,
				bonusDelta: itemBonus(item) - currentBonus
			});
		}
	}
	return { quote, rows };
}

export type BuyResult =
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
				| 'not-enough-gold'
				| 'unknown-item'
				| 'tier-too-high'
				| 'already-equipped'
				| 'would-downgrade';
			netCost: number;
	  };

/**
 * Buy a weapon by name. The player's `attack` is updated by the bonus delta
 * between the incoming item and their currently-equipped weapon. Items at
 * the same tier may have slightly different bonuses; cheaper items in a
 * tier give less attack, so a swap inside the same tier is meaningful.
 *
 * Charges `newPrice - tradeIn` gold (always >= 0). Refuses any swap that
 * would lower the player's stat (the UI prevents this too, but the engine
 * is the ultimate gate).
 */
export function buyWeapon(state: GameState, name: string): BuyResult {
	const item = findItem('weapon', name);
	if (!item) return { ok: false, reason: 'unknown-item', netCost: 0 };
	if (item.name === state.player.weaponName) {
		return { ok: false, reason: 'already-equipped', netCost: 0 };
	}
	if (item.tier > state.player.level) {
		return { ok: false, reason: 'tier-too-high', netCost: item.price };
	}
	const oldTier = state.player.weaponTier;
	const oldPrice = priceAtTier('weapon', oldTier);
	const tradeIn = Math.round(oldPrice * TRADE_IN_RATE);
	const netCost = Math.max(0, item.price - tradeIn);
	const currentBonus = currentItemBonus(state, 'weapon');
	const bonusDelta = itemBonus(item) - currentBonus;
	if (bonusDelta < 0) {
		return { ok: false, reason: 'would-downgrade', netCost };
	}
	if (state.player.gold < netCost) {
		return { ok: false, reason: 'not-enough-gold', netCost };
	}
	state.player.gold -= netCost;
	state.player.attack += bonusDelta;
	state.player.weaponTier = item.tier;
	state.player.weaponName = item.name;
	return { ok: true, netCost, tradeIn, oldTier, newTier: item.tier, bonusDelta };
}

export function buyArmor(state: GameState, name: string): BuyResult {
	const item = findItem('armor', name);
	if (!item) return { ok: false, reason: 'unknown-item', netCost: 0 };
	if (item.name === state.player.armorName) {
		return { ok: false, reason: 'already-equipped', netCost: 0 };
	}
	if (item.tier > state.player.level) {
		return { ok: false, reason: 'tier-too-high', netCost: item.price };
	}
	const oldTier = state.player.armorTier;
	const oldPrice = priceAtTier('armor', oldTier);
	const tradeIn = Math.round(oldPrice * TRADE_IN_RATE);
	const netCost = Math.max(0, item.price - tradeIn);
	const currentBonus = currentItemBonus(state, 'armor');
	const bonusDelta = itemBonus(item) - currentBonus;
	if (bonusDelta < 0) {
		return { ok: false, reason: 'would-downgrade', netCost };
	}
	if (state.player.gold < netCost) {
		return { ok: false, reason: 'not-enough-gold', netCost };
	}
	state.player.gold -= netCost;
	state.player.defense += bonusDelta;
	state.player.armorTier = item.tier;
	state.player.armorName = item.name;
	return { ok: true, netCost, tradeIn, oldTier, newTier: item.tier, bonusDelta };
}

/* -------------------------------------------------------------------------- */
/*                              Internal helpers                              */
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
