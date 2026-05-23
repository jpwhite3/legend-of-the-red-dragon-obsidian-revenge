import { describe, expect, it } from 'vitest';
import { bellLord } from './bell';
import { createRng } from './rng';

describe('bellLord', () => {
	it('returns min when min === max', () => {
		const rng = createRng(1);
		expect(bellLord(rng, 7, 7)).toBe(7);
	});

	it('swaps min/max if reversed (matches PHP)', () => {
		const rng = createRng(123);
		const a = bellLord(createRng(123), 0, 100);
		const b = bellLord(rng, 100, 0);
		expect(b).toBe(a);
	});

	it('is deterministic for the same seed', () => {
		const a = createRng(2026);
		const b = createRng(2026);
		const seqA = Array.from({ length: 100 }, () => bellLord(a, 0, 100));
		const seqB = Array.from({ length: 100 }, () => bellLord(b, 0, 100));
		expect(seqA).toEqual(seqB);
	});

	it('median of 0..100 sits near 50 (LotGD inverse-CDF table)', () => {
		const rng = createRng(99);
		const samples = Array.from({ length: 5000 }, () => bellLord(rng, 0, 100));
		samples.sort((a, b) => a - b);
		const median = samples[Math.floor(samples.length / 2)]!;
		expect(median).toBeGreaterThan(40);
		expect(median).toBeLessThan(60);
	});

	it('roughly 90% of rolls fall inside [min, max]', () => {
		const rng = createRng(11);
		const N = 10_000;
		let inside = 0;
		for (let i = 0; i < N; i++) {
			const v = bellLord(rng, 0, 100);
			if (v >= 0 && v <= 100) inside++;
		}
		// LotGD's table puts the 5th percentile at 0 and the 95th at 1, so
		// 90% should land in the [0, 100] window (we allow a 4-percentage
		// point wobble for sample noise).
		const ratio = inside / N;
		expect(ratio).toBeGreaterThan(0.86);
		expect(ratio).toBeLessThan(0.94);
	});

	it('tails extend slightly outside the requested range', () => {
		const rng = createRng(1234);
		let sawBelow = false;
		let sawAbove = false;
		for (let i = 0; i < 20_000; i++) {
			const v = bellLord(rng, 0, 100);
			if (v < 0) sawBelow = true;
			if (v > 100) sawAbove = true;
			if (sawBelow && sawAbove) break;
		}
		expect(sawBelow).toBe(true);
		expect(sawAbove).toBe(true);
	});
});
