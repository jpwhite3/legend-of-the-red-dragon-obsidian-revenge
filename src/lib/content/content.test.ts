/**
 * Validates every ported content module against its Zod schema and the
 * gameplay invariants we rely on (level coverage, tier coverage, no empty
 * names, etc.). If the extractor regresses these tests catch it before
 * shipping.
 */
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import {
	ARMOR,
	COMPANIONS,
	CONTENT_COUNTS,
	CREATURES,
	MASTERS,
	MOUNTS,
	TITLES,
	WEAPONS,
	armorAtTier,
	creaturesForLevel,
	masterForLevel,
	titleForKills,
	weaponsAtTier
} from './index';
import {
	CompanionSchema,
	CreatureSchema,
	ItemSchema,
	MasterSchema,
	MountSchema,
	TitleSchema
} from './schema';

describe('content: counts', () => {
	it('matches the targets from the design plan', () => {
		expect(CONTENT_COUNTS).toEqual({
			armor: 195,
			companions: 2,
			creatures: 288,
			masters: 14,
			mounts: 3,
			titles: 32,
			weapons: 195
		});
	});
});

describe('content: schema validation', () => {
	it('every creature passes CreatureSchema', () => {
		expect(() => z.array(CreatureSchema).parse(CREATURES)).not.toThrow();
	});

	it('every weapon passes ItemSchema', () => {
		expect(() => z.array(ItemSchema).parse(WEAPONS)).not.toThrow();
	});

	it('every armor passes ItemSchema', () => {
		expect(() => z.array(ItemSchema).parse(ARMOR)).not.toThrow();
	});

	it('every master passes MasterSchema', () => {
		expect(() => z.array(MasterSchema).parse(MASTERS)).not.toThrow();
	});

	it('every title passes TitleSchema', () => {
		expect(() => z.array(TitleSchema).parse(TITLES)).not.toThrow();
	});

	it('every mount passes MountSchema', () => {
		expect(() => z.array(MountSchema).parse(MOUNTS)).not.toThrow();
	});

	it('every companion passes CompanionSchema', () => {
		expect(() => z.array(CompanionSchema).parse(COMPANIONS)).not.toThrow();
	});
});

describe('content: gameplay invariants', () => {
	it('forest creatures cover every level 1-15', () => {
		for (let lvl = 1; lvl <= 15; lvl++) {
			expect(creaturesForLevel(lvl, 'forest').length).toBeGreaterThan(0);
		}
	});

	it('there are graveyard creatures', () => {
		expect(CREATURES.some((c) => c.graveyard)).toBe(true);
	});

	it('every level 1-14 has a master', () => {
		for (let lvl = 1; lvl <= 14; lvl++) {
			expect(masterForLevel(lvl), `missing master at level ${lvl}`).toBeDefined();
		}
	});

	it('master 1 is Halder and master 14 is Turgon (LORD canon)', () => {
		expect(masterForLevel(1)?.name).toBe('Halder');
		expect(masterForLevel(14)?.name).toBe('Turgon');
	});

	it('flavor text references to renamed masters are rewritten', () => {
		for (const m of MASTERS) {
			expect(m.winText).not.toMatch(/Mireraband/);
			expect(m.loseText).not.toMatch(/Mireraband/);
		}
	});

	it('every weapon and armor tier 1-15 has at least one option', () => {
		for (let t = 1; t <= 15; t++) {
			expect(weaponsAtTier(t).length, `weapons tier ${t}`).toBeGreaterThan(0);
			expect(armorAtTier(t).length, `armor tier ${t}`).toBeGreaterThan(0);
		}
	});

	it('average weapon price monotonically increases with tier', () => {
		// Within-tier price variance (see port-content.mjs `applyWithinTierVariance`)
		// makes individual items overlap across adjacent tiers (e.g. tier-8 "strong"
		// can cost more than tier-9 "weak"), but the *average* must still climb.
		const tierAvg = new Map<number, number>();
		const tierCount = new Map<number, number>();
		const tierSum = new Map<number, number>();
		for (const w of WEAPONS) {
			tierSum.set(w.tier, (tierSum.get(w.tier) ?? 0) + w.price);
			tierCount.set(w.tier, (tierCount.get(w.tier) ?? 0) + 1);
		}
		for (const [t, sum] of tierSum) tierAvg.set(t, sum / tierCount.get(t)!);
		const tiers = Array.from(tierAvg.keys()).sort((a, b) => a - b);
		for (let i = 1; i < tiers.length; i++) {
			const prev = tierAvg.get(tiers[i - 1])!;
			const curr = tierAvg.get(tiers[i])!;
			expect(
				curr,
				`tier ${tiers[i]} avg (${curr}) not pricier than ${tiers[i - 1]} avg (${prev})`
			).toBeGreaterThan(prev);
		}
	});

	it('within-tier weapons offer at least two distinct prices', () => {
		// The headline "shop variety" fix — each tier should have meaningfully
		// different picks, not 13 identically-priced flavor reskins.
		for (let t = 1; t <= 15; t++) {
			const tierItems = weaponsAtTier(t);
			const prices = new Set(tierItems.map((w) => w.price));
			expect(prices.size, `tier ${t} only has one price`).toBeGreaterThanOrEqual(2);
		}
	});

	it('within-tier armor offers at least two distinct prices', () => {
		for (let t = 1; t <= 15; t++) {
			const tierItems = armorAtTier(t);
			const prices = new Set(tierItems.map((a) => a.price));
			expect(prices.size, `tier ${t} only has one price`).toBeGreaterThanOrEqual(2);
		}
	});

	it('titles cover dragon kills 0-31', () => {
		for (let k = 0; k < 32; k++) {
			expect(titleForKills(k).dragonKills).toBe(k);
		}
	});

	it('title lookup beyond 31 returns the cap title (God / Goddess)', () => {
		const cap = titleForKills(99);
		expect(cap.masculine).toBe('God');
		expect(cap.feminine).toBe('Goddess');
	});

	it('all mount IDs are unique', () => {
		const ids = MOUNTS.map((m) => m.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('all creature IDs are unique', () => {
		const ids = CREATURES.map((c) => c.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('no creature names are empty after cleanup', () => {
		for (const c of CREATURES) expect(c.name).not.toBe('');
	});
});
