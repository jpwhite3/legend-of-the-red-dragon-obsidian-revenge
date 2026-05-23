/**
 * Save-layer tests. The slot CRUD path uses idb-keyval; we install
 * `fake-indexeddb` to keep tests hermetic and node-only.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { newWarrior } from './factory';
import {
	assertSlotId,
	deleteSlot,
	exportSave,
	importSave,
	listSlots,
	loadSlot,
	saveSlot,
	getActiveSlot,
	setActiveSlot,
	ImportError
} from './save';
import { MAX_SAVE_SLOTS } from './constants';

beforeEach(() => {
	localStorage.clear();
});

afterEach(async () => {
	for (let i = 0; i < MAX_SAVE_SLOTS; i++) {
		try {
			await deleteSlot(i);
		} catch {
			// best-effort cleanup
		}
	}
});

describe('exportSave / importSave', () => {
	it('round-trips a state via JSON', () => {
		const state = newWarrior({
			name: 'Exporter',
			gender: 'Female',
			race: 'Elf',
			className: 'Mystical'
		});
		const json = exportSave(state);
		const recovered = importSave(json);
		expect(recovered).toEqual(state);
	});

	it('rejects a non-LORD JSON blob', () => {
		expect(() => importSave('null')).toThrow(ImportError);
		expect(() => importSave('{"kind":"some-other-game"}')).toThrow(ImportError);
		expect(() => importSave('{"kind":"lord-save"}')).toThrow(ImportError);
	});

	it('rejects malformed JSON', () => {
		expect(() => importSave('this is not json')).toThrow(ImportError);
	});
});

describe('slot CRUD', () => {
	it('returns null for an empty slot', async () => {
		const result = await loadSlot(0);
		expect(result).toBeNull();
	});

	it('saves and loads a slot, preserving state', async () => {
		const state = newWarrior({
			name: 'Saver',
			gender: 'Male',
			race: 'Dwarf',
			className: 'Death Knight'
		});
		await saveSlot(2, state);
		const recovered = await loadSlot(2);
		expect(recovered).not.toBeNull();
		// lastPlayedAt is updated on save, so compare structurally except for that field.
		expect(recovered!.player).toEqual(state.player);
		expect(recovered!.daily).toEqual(state.daily);
		expect(recovered!.world).toEqual(state.world);
	});

	it('deletes a slot cleanly', async () => {
		const state = newWarrior({
			name: 'Doomed',
			gender: 'Male',
			race: 'Hobbit',
			className: 'Thieving'
		});
		await saveSlot(1, state);
		await deleteSlot(1);
		expect(await loadSlot(1)).toBeNull();
	});

	it('listSlots returns metadata for every slot, padded with empties', async () => {
		const state = newWarrior({
			name: 'Listed',
			gender: 'Other',
			race: 'Elf',
			className: 'Mystical'
		});
		await saveSlot(3, state);
		const list = await listSlots();
		expect(list).toHaveLength(MAX_SAVE_SLOTS);
		expect(list[0]!.exists).toBe(false);
		expect(list[3]!.exists).toBe(true);
		expect(list[3]!.warriorName).toBe('Listed');
		expect(list[3]!.className).toBe('Mystical');
	});

	it('rejects out-of-range slot ids', () => {
		expect(() => assertSlotId(-1)).toThrow(RangeError);
		expect(() => assertSlotId(MAX_SAVE_SLOTS)).toThrow(RangeError);
		expect(() => assertSlotId(1.5)).toThrow(RangeError);
	});
});

describe('active-slot pointer', () => {
	it('starts unset', () => {
		expect(getActiveSlot()).toBeNull();
	});

	it('persists and clears via setActiveSlot', () => {
		setActiveSlot(2);
		expect(getActiveSlot()).toBe(2);
		setActiveSlot(null);
		expect(getActiveSlot()).toBeNull();
	});

	it('returns null on corrupt values', () => {
		localStorage.setItem('lord:active-slot', 'banana');
		expect(getActiveSlot()).toBeNull();
		localStorage.setItem('lord:active-slot', '99');
		expect(getActiveSlot()).toBeNull();
	});
});
