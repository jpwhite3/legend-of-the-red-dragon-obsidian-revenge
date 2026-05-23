/**
 * Vitest setup. Patches around two ecosystem quirks:
 *
 * 1. Node 25 ships an experimental built-in `localStorage` that is enabled
 *    without a valid backing file in our test runner, leaving the global
 *    bound to an empty no-op object. We install a minimal in-memory Storage
 *    shim before each test so settings.svelte.ts and save.ts work.
 *
 * 2. fake-indexeddb is auto-imported from save.test.ts to provide a node-only
 *    IndexedDB implementation.
 */

class MemoryStorage implements Storage {
	#data = new Map<string, string>();

	get length(): number {
		return this.#data.size;
	}

	clear(): void {
		this.#data.clear();
	}

	getItem(key: string): string | null {
		return this.#data.has(key) ? this.#data.get(key)! : null;
	}

	setItem(key: string, value: string): void {
		this.#data.set(key, String(value));
	}

	removeItem(key: string): void {
		this.#data.delete(key);
	}

	key(index: number): string | null {
		return Array.from(this.#data.keys())[index] ?? null;
	}
}

function installShim(): void {
	const shim = new MemoryStorage();
	try {
		Object.defineProperty(globalThis, 'localStorage', {
			value: shim,
			writable: true,
			configurable: true
		});
	} catch {
		// Already patched.
	}
	if (typeof window !== 'undefined') {
		try {
			Object.defineProperty(window, 'localStorage', {
				value: shim,
				writable: true,
				configurable: true
			});
		} catch {
			// noop
		}
	}
}

installShim();

import { beforeEach } from 'vitest';
beforeEach(() => {
	installShim();
});
