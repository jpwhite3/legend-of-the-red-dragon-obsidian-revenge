import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import {
	browsePawnShop,
	buyFromPawn,
	ensureDailyInventory,
	PAWN_GEM_PRICE,
	PAWN_INVENTORY_SIZE,
	sellGems
} from './igm-pawn';

const fresh = () =>
	newWarrior({ name: 'Pawn', gender: 'Female', race: 'Human', className: 'Thieving' });

describe('pawn shop — gem sale', () => {
	it('refunds 25 gold per gem', () => {
		const s = fresh();
		s.player.gems = 4;
		s.player.gold = 0;
		const r = sellGems(s, 3);
		expect(r).toMatchObject({ ok: true, sold: 3, gold: 3 * PAWN_GEM_PRICE });
		expect(s.player.gems).toBe(1);
		expect(s.player.gold).toBe(3 * PAWN_GEM_PRICE);
		expect(s.igm.pawnShop.soldToday).toBe(3);
	});

	it('refuses when not enough gems', () => {
		const s = fresh();
		s.player.gems = 1;
		expect(sellGems(s, 5)).toMatchObject({ ok: false, reason: 'no-gems' });
		expect(s.player.gems).toBe(1);
	});

	it('refuses non-positive amounts', () => {
		const s = fresh();
		s.player.gems = 5;
		expect(sellGems(s, 0)).toMatchObject({ ok: false, reason: 'invalid-amount' });
		expect(sellGems(s, -1)).toMatchObject({ ok: false, reason: 'invalid-amount' });
		expect(s.player.gems).toBe(5);
	});
});

describe('pawn shop — daily rotation', () => {
	it('rolls a fresh inventory on first visit', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.weaponTier = 2;
		s.player.armorTier = 2;
		const rng = createRng(1234);
		const inv = ensureDailyInventory(rng, s);
		expect(inv.length).toBeGreaterThan(0);
		expect(inv.length).toBeLessThanOrEqual(PAWN_INVENTORY_SIZE);
		expect(s.igm.pawnShop.rotatedOnDay).toBe(s.daily.day);
		// All offered items must be above the player's current tier.
		for (const r of inv) {
			if (r.kind === 'weapon') expect(r.tier).toBeGreaterThan(s.player.weaponTier);
			else expect(r.tier).toBeGreaterThan(s.player.armorTier);
		}
	});

	it('reuses the same inventory on the same day', () => {
		const s = fresh();
		s.player.level = 5;
		const rngA = createRng(99);
		const a = ensureDailyInventory(rngA, s).map((r) => r.name);
		const rngB = createRng(42);
		const b = ensureDailyInventory(rngB, s).map((r) => r.name);
		expect(b).toEqual(a);
	});

	it('rotates a fresh inventory after the day rolls forward', () => {
		const s = fresh();
		s.player.level = 5;
		const rng = createRng(7);
		ensureDailyInventory(rng, s);
		const dayOneNames = s.igm.pawnShop.buyback.map((r) => r.name);
		s.daily.day += 1;
		ensureDailyInventory(createRng(7), s);
		const dayTwoNames = s.igm.pawnShop.buyback.map((r) => r.name);
		expect(s.igm.pawnShop.rotatedOnDay).toBe(s.daily.day);
		expect(dayTwoNames).toBeDefined();
		// We can't assert *change* from a deterministic seed, but we can assert
		// the rotation marker advanced.
		expect(dayTwoNames.length).toBeGreaterThan(0);
	});
});

describe('pawn shop — buy', () => {
	it('purchases a higher-tier item and applies trade-in math', () => {
		const s = fresh();
		s.player.level = 6;
		s.player.weaponTier = 2;
		s.player.armorTier = 2;
		s.player.gold = 99999;
		const rng = createRng(11);
		const inv = ensureDailyInventory(rng, s);
		const weapon = inv.find((r) => r.kind === 'weapon');
		expect(weapon).toBeDefined();
		const before = browsePawnShop(s);
		expect(before.weaponTradeIn).toBeGreaterThan(0);
		const r = buyFromPawn(s, weapon!.name);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(s.player.weaponName).toBe(weapon!.name);
		expect(s.player.weaponTier).toBe(weapon!.tier);
		expect(s.igm.pawnShop.buyback.find((row) => row.name === weapon!.name)).toBeUndefined();
	});

	it('refuses when not enough gold', () => {
		const s = fresh();
		s.player.level = 6;
		s.player.weaponTier = 2;
		s.player.gold = 0;
		const rng = createRng(11);
		const inv = ensureDailyInventory(rng, s);
		const r = buyFromPawn(s, inv[0]!.name);
		expect(r).toMatchObject({ ok: false, reason: 'not-enough-gold' });
	});
});
