/**
 * Seeded RNG for deterministic gameplay (replays, reproducible bug reports,
 * and predictable test cases).
 *
 * mulberry32: 32-bit state, fast, good distribution for a single-player game.
 * https://en.wikipedia.org/wiki/Linear_congruential_generator
 */

export type Rng = {
	/** Next float in [0, 1). */
	next(): number;
	/** Integer in [min, max] inclusive. */
	int(min: number, max: number): number;
	/** Bell-curve roll: average of three uniform rolls in [min, max], rounded. */
	bell(min: number, max: number): number;
	/** True with probability `p` (p in [0,1]). */
	chance(p: number): boolean;
	/** Pick a random element. */
	pick<T>(arr: readonly T[]): T;
	/** Pick a weighted element. Weights must be > 0. */
	weightedPick<T>(items: readonly { value: T; weight: number }[]): T;
	/** Snapshot of current state (for save). */
	getState(): number;
	/** Restore from a snapshot (for load). */
	setState(s: number): void;
};

export function createRng(seed: number): Rng {
	let state = seed >>> 0;

	function next(): number {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	}

	function int(min: number, max: number): number {
		if (max < min) [min, max] = [max, min];
		return Math.floor(next() * (max - min + 1)) + min;
	}

	function bell(min: number, max: number): number {
		if (max < min) [min, max] = [max, min];
		const a = next() * (max - min) + min;
		const b = next() * (max - min) + min;
		const c = next() * (max - min) + min;
		return Math.round((a + b + c) / 3);
	}

	function chance(p: number): boolean {
		return next() < p;
	}

	function pick<T>(arr: readonly T[]): T {
		if (arr.length === 0) throw new Error('Cannot pick from an empty array');
		return arr[int(0, arr.length - 1)]!;
	}

	function weightedPick<T>(items: readonly { value: T; weight: number }[]): T {
		if (items.length === 0) throw new Error('Cannot pick from an empty array');
		let total = 0;
		for (const i of items) {
			if (i.weight <= 0) throw new Error('Weights must be > 0');
			total += i.weight;
		}
		let roll = next() * total;
		for (const i of items) {
			roll -= i.weight;
			if (roll < 0) return i.value;
		}
		return items[items.length - 1]!.value;
	}

	return {
		next,
		int,
		bell,
		chance,
		pick,
		weightedPick,
		getState: () => state,
		setState: (s) => {
			state = s >>> 0;
		}
	};
}

/** Generate a random 32-bit seed using Web Crypto when available, else Math.random. */
export function randomSeed(): number {
	if (typeof globalThis.crypto?.getRandomValues === 'function') {
		const arr = new Uint32Array(1);
		globalThis.crypto.getRandomValues(arr);
		return arr[0]!;
	}
	return Math.floor(Math.random() * 0x100000000) >>> 0;
}
