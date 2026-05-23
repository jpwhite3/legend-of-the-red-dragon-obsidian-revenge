import { describe, expect, it } from 'vitest';
import { ARMOR, WEAPONS, armorAtTier, itemBonus, weaponsAtTier } from '$lib/content';
import {
	ARMOR_PRICES,
	BANK_INTEREST_CAP,
	BANK_TRANSFER_FEE,
	gypsySeanceCost,
	healerFullHealCost,
	innRoomCost,
	TRADE_IN_RATE,
	WEAPON_PRICES
} from '../constants';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import {
	applyDailyInterest,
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
	withdrawGold
} from './economy';

const seed = (n = 1) => createRng(n);

const fresh = () =>
	newWarrior({
		name: 'Aerith',
		gender: 'Female',
		race: 'Human',
		className: 'Death Knight'
	});

describe('bank reducer', () => {
	it('deposits exact amounts and clamps to gold-on-hand when 0 is passed', () => {
		const s = fresh();
		s.player.gold = 100;
		s.player.bank = 0;

		const r1 = depositGold(s, 30);
		expect(r1).toMatchObject({ ok: true, moved: 30, gold: 70, balance: 30 });

		// 0 sweeps everything
		const r2 = depositGold(s, 0);
		expect(r2).toMatchObject({ ok: true, moved: 70, gold: 0, balance: 100 });
	});

	it('withdraws exact amounts and clamps to balance', () => {
		const s = fresh();
		s.player.gold = 0;
		s.player.bank = 250;

		const r1 = withdrawGold(s, 100);
		expect(r1).toMatchObject({ ok: true, moved: 100, gold: 100, balance: 150 });

		const r2 = withdrawGold(s, 0);
		expect(r2).toMatchObject({ ok: true, moved: 150, gold: 250, balance: 0 });
	});

	it('refuses deposit when no gold and withdraw when no balance', () => {
		const s = fresh();
		s.player.gold = 0;
		s.player.bank = 0;
		expect(depositGold(s, 10).ok).toBe(false);
		expect(withdrawGold(s, 10).ok).toBe(false);
	});

	it('rejects negative or non-finite amounts', () => {
		const s = fresh();
		s.player.gold = 100;
		expect(depositGold(s, -1).ok).toBe(false);
		expect(depositGold(s, Number.NaN).ok).toBe(false);
		expect(withdrawGold(s, -1).ok).toBe(false);
	});
});

describe('applyDailyInterest', () => {
	it('grants interest to a player who used most of their turns', () => {
		const s = fresh();
		s.player.bank = 1000;
		s.daily.turns = 0;
		const r = applyDailyInterest(seed(11), s);
		expect(r.suppressedReason).toBeNull();
		expect(r.ratePct).toBeGreaterThanOrEqual(1);
		expect(r.ratePct).toBeLessThanOrEqual(10);
		expect(s.player.bank).toBe(1000 + r.gained);
	});

	it('suppresses interest when too many turns remain', () => {
		const s = fresh();
		s.player.bank = 1000;
		s.daily.turns = 8;
		const r = applyDailyInterest(seed(12), s);
		expect(r.suppressedReason).toBe('lazy');
		expect(s.player.bank).toBe(1000);
	});

	it('suppresses interest at the solvency cap', () => {
		const s = fresh();
		s.player.bank = BANK_INTEREST_CAP + 1;
		s.daily.turns = 0;
		const r = applyDailyInterest(seed(13), s);
		expect(r.suppressedReason).toBe('capped');
	});

	it('charges interest on negative balances (debt grows)', () => {
		const s = fresh();
		s.player.bank = -500;
		s.daily.turns = 0;
		const r = applyDailyInterest(seed(14), s);
		expect(r.suppressedReason).toBeNull();
		expect(r.gained).toBeLessThanOrEqual(0);
		expect(s.player.bank).toBeLessThanOrEqual(-500);
	});

	it('is idempotent inside the same day', () => {
		const s = fresh();
		s.player.bank = 1000;
		s.daily.turns = 0;
		const r1 = applyDailyInterest(seed(15), s);
		const balanceAfterFirst = s.player.bank;
		const r2 = applyDailyInterest(seed(15), s);
		expect(r1.gained).toBeGreaterThan(0);
		expect(r2.gained).toBe(0);
		expect(s.player.bank).toBe(balanceAfterFirst);
	});
});

describe('healer', () => {
	it('quote.full matches the canonical formula', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.maxHp = 50;
		s.player.hp = 30;
		const q = quoteHealer(s);
		expect(q.full).toBe(healerFullHealCost(5, 30, 50));
	});

	it('payHealer 100% restores HP to max and bills the full price', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.maxHp = 50;
		s.player.hp = 10;
		s.player.gold = 1000;
		const expected = healerFullHealCost(5, 10, 50);
		const r = payHealer(s, 100);
		expect(r.ok).toBe(true);
		if (r.ok) {
			expect(r.cost).toBe(expected);
			expect(r.healed).toBe(40);
		}
		expect(s.player.hp).toBe(50);
		expect(s.player.gold).toBe(1000 - expected);
		expect(s.daily.healerVisits).toBe(1);
	});

	it('payHealer 50% heals half the missing HP', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.maxHp = 50;
		s.player.hp = 10;
		s.player.gold = 1000;
		const r = payHealer(s, 50);
		expect(r.ok).toBe(true);
		if (r.ok) {
			expect(r.healed).toBe(20);
		}
		expect(s.player.hp).toBe(30);
	});

	it('refuses healing at full HP', () => {
		const s = fresh();
		s.player.maxHp = 30;
		s.player.hp = 30;
		const r = payHealer(s, 100);
		expect(r).toMatchObject({ ok: false, reason: 'full-hp' });
	});

	it('refuses healing without gold', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.maxHp = 50;
		s.player.hp = 10;
		s.player.gold = 0;
		const r = payHealer(s, 100);
		expect(r).toMatchObject({ ok: false, reason: 'not-enough-gold' });
	});

	it('rejects invalid percent values', () => {
		const s = fresh();
		s.player.maxHp = 30;
		s.player.hp = 5;
		s.player.gold = 1000;
		expect(payHealer(s, 0)).toMatchObject({ ok: false, reason: 'invalid-pct' });
		expect(payHealer(s, 101)).toMatchObject({ ok: false, reason: 'invalid-pct' });
		expect(payHealer(s, 25)).toMatchObject({ ok: false, reason: 'invalid-pct' });
	});
});

describe('inn', () => {
	it('quote computes both gold and bank-pay variants', () => {
		const s = fresh();
		s.player.level = 5;
		const q = quoteInn(s);
		const expectedGold = innRoomCost(5);
		expect(q.gold).toBe(expectedGold);
		expect(q.bank).toBe(expectedGold + Math.round(expectedGold * BANK_TRANSFER_FEE));
	});

	it('rentInnRoom (gold) charges the player and refills HP', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.maxHp = 60;
		s.player.hp = 7;
		s.player.gold = 1000;
		const expected = innRoomCost(5);
		const r = rentInnRoom(s, 'gold');
		expect(r.ok).toBe(true);
		expect(s.player.hp).toBe(60);
		expect(s.player.gold).toBe(1000 - expected);
		expect(s.daily.innRented).toBe(true);
	});

	it('rentInnRoom (bank) charges the surcharge and refills HP', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.maxHp = 60;
		s.player.hp = 7;
		s.player.gold = 0;
		s.player.bank = 1000;
		const expected = innRoomCost(5) + Math.round(innRoomCost(5) * BANK_TRANSFER_FEE);
		const r = rentInnRoom(s, 'bank');
		expect(r.ok).toBe(true);
		expect(s.player.hp).toBe(60);
		expect(s.player.bank).toBe(1000 - expected);
	});

	it('refuses to rent twice in the same day', () => {
		const s = fresh();
		s.player.level = 1;
		s.player.gold = 10_000;
		expect(rentInnRoom(s, 'gold').ok).toBe(true);
		const r2 = rentInnRoom(s, 'gold');
		expect(r2).toMatchObject({ ok: false, reason: 'already-rented' });
	});

	it('refuses bank-pay if balance is short', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.gold = 0;
		s.player.bank = 1;
		expect(rentInnRoom(s, 'bank').ok).toBe(false);
	});
});

describe('gypsy seance', () => {
	it('charges level*20 gold and emits a whisper', () => {
		const s = fresh();
		s.player.level = 4;
		s.player.gold = 200;
		const r = buySeance(seed(21), s);
		expect(r.ok).toBe(true);
		if (r.ok) {
			expect(r.cost).toBe(gypsySeanceCost(4));
			expect(r.whisper).toMatch(/.+/);
		}
		expect(s.player.gold).toBe(200 - gypsySeanceCost(4));
		expect(s.daily.gypsySeancesToday).toBe(1);
	});

	it('refuses without enough gold', () => {
		const s = fresh();
		s.player.level = 4;
		s.player.gold = 1;
		const r = buySeance(seed(22), s);
		expect(r.ok).toBe(false);
		expect(s.player.gold).toBe(1);
	});

	it('refuses a second seance on the same day even with gold', () => {
		const s = fresh();
		s.player.level = 4;
		s.player.gold = 10_000;
		const first = buySeance(seed(23), s);
		expect(first.ok).toBe(true);
		const second = buySeance(seed(24), s);
		expect(second.ok).toBe(false);
		if (!second.ok) expect(second.reason).toBe('used-today');
		// Gold should not have been charged for the refused attempt.
		expect(s.player.gold).toBe(10_000 - gypsySeanceCost(4));
		expect(s.daily.gypsySeancesToday).toBe(1);
	});
});

describe('weapon shop', () => {
	it('only lists weapons up to the player level', () => {
		const s = fresh();
		s.player.level = 3;
		s.player.gold = 50_000;
		const view = browseWeaponShop(s);
		for (const row of view.rows) {
			expect(row.item.tier).toBeGreaterThanOrEqual(1);
			expect(row.item.tier).toBeLessThanOrEqual(3);
		}
	});

	it('netCost = price - tradeIn for the equipped weapon', () => {
		const s = fresh();
		s.player.level = 3;
		s.player.gold = 50_000;
		s.player.weaponTier = 2;
		s.player.weaponName = weaponsAtTier(2)[0]!.name;
		const view = browseWeaponShop(s);
		const expectedTradeIn = Math.round(WEAPON_PRICES[2]! * TRADE_IN_RATE);
		expect(view.quote.tradeIn).toBe(expectedTradeIn);
		const sample = view.rows.find((r) => r.item.tier === 3)!;
		expect(sample.netCost).toBe(Math.max(0, sample.item.price - expectedTradeIn));
	});

	it('buying upgrades attack by the bonus delta and charges netCost', () => {
		const s = fresh();
		s.player.level = 3;
		s.player.attack = 1; // Fists
		s.player.gold = 5000;
		const tierThreeWeapon = weaponsAtTier(3)[0]!;
		const r = buyWeapon(s, tierThreeWeapon.name);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(s.player.weaponTier).toBe(3);
		expect(s.player.weaponName).toBe(tierThreeWeapon.name);
		expect(s.player.attack).toBe(1 + itemBonus(tierThreeWeapon));
		expect(r.bonusDelta).toBe(itemBonus(tierThreeWeapon));
	});

	it('refuses a swap that would lower the player attack', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.gold = 100_000;
		// Find a "strong" (+1 bonus) tier-3 weapon and equip it.
		const strong = weaponsAtTier(3).find((w) => itemBonus(w) === 4);
		const weak = weaponsAtTier(3).find((w) => itemBonus(w) === 2);
		if (!strong || !weak) return; // content shape changed; skip
		s.player.weaponTier = strong.tier;
		s.player.weaponName = strong.name;
		s.player.attack = 1 + itemBonus(strong);
		const r = buyWeapon(s, weak.name);
		expect(r).toMatchObject({ ok: false, reason: 'would-downgrade' });
		// Player stays equipped with the strong item.
		expect(s.player.weaponName).toBe(strong.name);
	});

	it('refuses when not enough gold (after trade-in)', () => {
		const s = fresh();
		s.player.level = 3;
		s.player.gold = 1;
		const tierThreeWeapon = weaponsAtTier(3)[0]!;
		const r = buyWeapon(s, tierThreeWeapon.name);
		expect(r).toMatchObject({ ok: false, reason: 'not-enough-gold' });
	});

	it('refuses an unknown item', () => {
		const s = fresh();
		const r = buyWeapon(s, '__nope__');
		expect(r).toMatchObject({ ok: false, reason: 'unknown-item' });
	});

	it("refuses to buy the weapon you're already wielding", () => {
		const s = fresh();
		s.player.level = 3;
		s.player.gold = 5000;
		const tier3 = weaponsAtTier(3)[0]!;
		buyWeapon(s, tier3.name);
		const r = buyWeapon(s, tier3.name);
		expect(r).toMatchObject({ ok: false, reason: 'already-equipped' });
	});

	it("refuses tiers above the player's level", () => {
		const s = fresh();
		s.player.level = 2;
		s.player.gold = 100_000;
		const tierFive = weaponsAtTier(5)[0]!;
		const r = buyWeapon(s, tierFive.name);
		expect(r).toMatchObject({ ok: false, reason: 'tier-too-high' });
	});
});

describe('armor shop (parity smoke check)', () => {
	it('quote.tradeIn uses the armor price table', () => {
		const s = fresh();
		s.player.level = 3;
		s.player.armorTier = 2;
		s.player.armorName = armorAtTier(2)[0]!.name;
		const view = browseArmorShop(s);
		expect(view.quote.tradeIn).toBe(Math.round(ARMOR_PRICES[2]! * TRADE_IN_RATE));
	});

	it('buying armor updates defense by the bonus delta', () => {
		const s = fresh();
		s.player.level = 3;
		s.player.defense = 1;
		s.player.gold = 5000;
		const tier3 = armorAtTier(3)[0]!;
		const r = buyArmor(s, tier3.name);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(s.player.armorTier).toBe(3);
		expect(s.player.defense).toBe(1 + itemBonus(tier3));
		expect(r.bonusDelta).toBe(itemBonus(tier3));
	});

	it('content sanity: every tier 1..15 has at least one weapon and armor row', () => {
		for (let t = 1; t <= 15; t++) {
			expect(WEAPONS.some((w) => w.tier === t)).toBe(true);
			expect(ARMOR.some((a) => a.tier === t)).toBe(true);
		}
	});
});
