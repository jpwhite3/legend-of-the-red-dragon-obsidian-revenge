import { describe, expect, it } from 'vitest';
import { createRng, randomSeed } from './rng';

describe('rng', () => {
	it('is deterministic given the same seed', () => {
		const a = createRng(42);
		const b = createRng(42);
		const seqA = Array.from({ length: 100 }, () => a.next());
		const seqB = Array.from({ length: 100 }, () => b.next());
		expect(seqA).toEqual(seqB);
	});

	it('produces values in [0, 1)', () => {
		const rng = createRng(1);
		for (let i = 0; i < 1000; i++) {
			const v = rng.next();
			expect(v).toBeGreaterThanOrEqual(0);
			expect(v).toBeLessThan(1);
		}
	});

	it('int respects bounds', () => {
		const rng = createRng(7);
		for (let i = 0; i < 1000; i++) {
			const v = rng.int(3, 7);
			expect(v).toBeGreaterThanOrEqual(3);
			expect(v).toBeLessThanOrEqual(7);
			expect(Number.isInteger(v)).toBe(true);
		}
	});

	it('bell skews toward the middle', () => {
		const rng = createRng(99);
		const samples = Array.from({ length: 10_000 }, () => rng.bell(0, 100));
		const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
		expect(mean).toBeGreaterThan(40);
		expect(mean).toBeLessThan(60);
		// Variance should be lower than uniform (variance of uniform 0..100 is ~833)
		const variance = samples.reduce((acc, v) => acc + (v - mean) ** 2, 0) / samples.length;
		expect(variance).toBeLessThan(600);
	});

	it('chance honours probability roughly', () => {
		const rng = createRng(123);
		const trials = 10_000;
		let hits = 0;
		for (let i = 0; i < trials; i++) if (rng.chance(0.25)) hits++;
		const ratio = hits / trials;
		expect(ratio).toBeGreaterThan(0.22);
		expect(ratio).toBeLessThan(0.28);
	});

	it('pick covers all elements', () => {
		const rng = createRng(11);
		const arr = ['a', 'b', 'c', 'd'] as const;
		const seen = new Set<string>();
		for (let i = 0; i < 200; i++) seen.add(rng.pick(arr));
		expect(seen.size).toBe(4);
	});

	it('weightedPick respects weights', () => {
		const rng = createRng(2026);
		const items = [
			{ value: 'common', weight: 90 },
			{ value: 'rare', weight: 10 }
		];
		let common = 0;
		for (let i = 0; i < 5000; i++) if (rng.weightedPick(items) === 'common') common++;
		const ratio = common / 5000;
		expect(ratio).toBeGreaterThan(0.85);
		expect(ratio).toBeLessThan(0.94);
	});

	it('save/restore state reproduces the same sequence', () => {
		const rng = createRng(2026);
		for (let i = 0; i < 50; i++) rng.next();
		const snap = rng.getState();
		const next20 = Array.from({ length: 20 }, () => rng.next());
		rng.setState(snap);
		const next20Again = Array.from({ length: 20 }, () => rng.next());
		expect(next20).toEqual(next20Again);
	});

	it('randomSeed returns a uint32', () => {
		const s = randomSeed();
		expect(Number.isInteger(s)).toBe(true);
		expect(s).toBeGreaterThanOrEqual(0);
		expect(s).toBeLessThanOrEqual(0xffffffff);
	});
});
