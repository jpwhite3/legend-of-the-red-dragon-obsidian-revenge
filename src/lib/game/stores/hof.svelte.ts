import { listHofEntries, recordHofEntry, clearHof } from '../save';
import type { HofEntry } from '../schema';

class HofStore {
	#entries = $state<HofEntry[]>([]);
	#loaded = $state(false);

	get entries() {
		return this.#entries;
	}
	get loaded() {
		return this.#loaded;
	}

	async load(): Promise<void> {
		this.#entries = await listHofEntries();
		this.#loaded = true;
	}

	async record(entry: HofEntry): Promise<void> {
		await recordHofEntry(entry);
		await this.load();
	}

	async clear(): Promise<void> {
		await clearHof();
		this.#entries = [];
	}
}

export const hof = new HofStore();
