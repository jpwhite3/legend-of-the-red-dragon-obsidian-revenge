import { createStore, del, get, keys, set, values } from 'idb-keyval';
import { MAX_SAVE_SLOTS } from './constants';
import { migrate } from './migrate';
import {
	GameStateSchema,
	HofEntrySchema,
	SaveSlotMetaSchema,
	type GameState,
	type HofEntry,
	type SaveSlotMeta
} from './schema';

/**
 * Persistence layer.
 *
 * Each logical key/value collection lives in its own IndexedDB database.
 * idb-keyval's `createStore(dbName, storeName)` only sets up a single object
 * store per database, so we use one db per concern:
 *   - lord-saves      : slotId (number) → GameState
 *   - lord-saves-meta : slotId (number) → SaveSlotMeta
 *   - lord-hof        : entryId (string uuid) → HofEntry
 *
 * Slot metadata is denormalized so the slot picker can render without
 * deserializing every full save.
 */

const SAVES = createStore('lord-saves', 'data');
const META = createStore('lord-saves-meta', 'data');
const HOF = createStore('lord-hof', 'data');

/* -------------------------------------------------------------------------- */
/*                                 Save slots                                 */
/* -------------------------------------------------------------------------- */

function metaFor(slotId: number, state: GameState): SaveSlotMeta {
	return {
		slotId,
		exists: true,
		warriorName: state.player.name,
		level: state.player.level,
		day: state.daily.day,
		className: state.player.className,
		dragonKills: state.player.dragonKills,
		lastPlayedAt: state.meta.lastPlayedAt,
		schemaVersion: state.meta.schemaVersion
	};
}

function emptyMeta(slotId: number): SaveSlotMeta {
	return { slotId, exists: false };
}

/** Throws RangeError if slot id is outside [0, MAX_SAVE_SLOTS). */
export function assertSlotId(slotId: number): void {
	if (!Number.isInteger(slotId) || slotId < 0 || slotId >= MAX_SAVE_SLOTS) {
		throw new RangeError(`Save slot must be an integer in [0, ${MAX_SAVE_SLOTS})`);
	}
}

/** Save (or overwrite) slot. Updates both the state and slot metadata. */
export async function saveSlot(slotId: number, state: GameState): Promise<void> {
	assertSlotId(slotId);
	// Validate before persisting; corrupt state should never reach disk.
	const validated = GameStateSchema.parse(state);
	const updated: GameState = {
		...validated,
		meta: { ...validated.meta, lastPlayedAt: Date.now() }
	};
	await Promise.all([set(slotId, updated, SAVES), set(slotId, metaFor(slotId, updated), META)]);
}

/** Load a slot's state, running migrations. Returns null if slot is empty. */
export async function loadSlot(slotId: number): Promise<GameState | null> {
	assertSlotId(slotId);
	const raw = await get(slotId, SAVES);
	if (raw === undefined) return null;
	return migrate(raw);
}

/** Delete a slot and its metadata. */
export async function deleteSlot(slotId: number): Promise<void> {
	assertSlotId(slotId);
	await Promise.all([del(slotId, SAVES), del(slotId, META)]);
}

/** Read metadata for every slot, padding with empties so the array length is always MAX_SAVE_SLOTS. */
export async function listSlots(): Promise<SaveSlotMeta[]> {
	const raw = await values(META);
	const byId = new Map<number, SaveSlotMeta>();
	for (const entry of raw) {
		const parsed = SaveSlotMetaSchema.safeParse(entry);
		if (parsed.success) byId.set(parsed.data.slotId, parsed.data);
	}
	const out: SaveSlotMeta[] = [];
	for (let i = 0; i < MAX_SAVE_SLOTS; i++) {
		out.push(byId.get(i) ?? emptyMeta(i));
	}
	return out;
}

/* -------------------------------------------------------------------------- */
/*                              JSON export/import                            */
/* -------------------------------------------------------------------------- */

/** Stringify a save for download/share. */
export function exportSave(state: GameState): string {
	const validated = GameStateSchema.parse(state);
	return JSON.stringify(
		{ kind: 'lord-save', version: validated.meta.schemaVersion, state: validated },
		null,
		2
	);
}

export class ImportError extends Error {
	constructor(message: string, options?: { cause?: unknown }) {
		super(message, options);
		this.name = 'ImportError';
	}
}

/** Parse and validate a JSON-exported save (running migrations as needed). */
export function importSave(json: string): GameState {
	let parsed: unknown;
	try {
		parsed = JSON.parse(json);
	} catch (cause) {
		throw new ImportError('File is not valid JSON', { cause });
	}
	if (!parsed || typeof parsed !== 'object') {
		throw new ImportError('Imported JSON is not a save file');
	}
	const wrapper = parsed as { kind?: unknown; state?: unknown };
	if (wrapper.kind !== 'lord-save') {
		throw new ImportError('Not a Legend of the Red Dragon save file');
	}
	try {
		return migrate(wrapper.state);
	} catch (cause) {
		throw new ImportError('Save data could not be migrated to the current version', {
			cause
		});
	}
}

/* -------------------------------------------------------------------------- */
/*                                Hall of Fame                                */
/* -------------------------------------------------------------------------- */

export async function recordHofEntry(entry: HofEntry): Promise<void> {
	const validated = HofEntrySchema.parse(entry);
	await set(validated.id, validated, HOF);
}

export async function listHofEntries(): Promise<HofEntry[]> {
	const raw = await values(HOF);
	const valid: HofEntry[] = [];
	for (const item of raw) {
		const parsed = HofEntrySchema.safeParse(item);
		if (parsed.success) valid.push(parsed.data);
	}
	// Best warriors first: prioritise obsidian kill, then dragon kills, then level.
	return valid.sort((a, b) => {
		if (a.obsidianDefeated !== b.obsidianDefeated) return a.obsidianDefeated ? -1 : 1;
		if (a.dragonKills !== b.dragonKills) return b.dragonKills - a.dragonKills;
		if (a.level !== b.level) return b.level - a.level;
		return b.endedAt - a.endedAt;
	});
}

export async function clearHof(): Promise<void> {
	const ks = await keys(HOF);
	await Promise.all(ks.map((k) => del(k, HOF)));
}

/* -------------------------------------------------------------------------- */
/*                              Active-slot pointer                           */
/* -------------------------------------------------------------------------- */

const ACTIVE_SLOT_KEY = 'lord:active-slot';

/** localStorage-backed pointer so the app remembers which slot was last played. */
export function getActiveSlot(): number | null {
	if (typeof localStorage === 'undefined') return null;
	const raw = localStorage.getItem(ACTIVE_SLOT_KEY);
	if (raw === null) return null;
	const n = Number.parseInt(raw, 10);
	if (Number.isNaN(n)) return null;
	try {
		assertSlotId(n);
	} catch {
		return null;
	}
	return n;
}

export function setActiveSlot(slotId: number | null): void {
	if (typeof localStorage === 'undefined') return;
	if (slotId === null) {
		localStorage.removeItem(ACTIVE_SLOT_KEY);
		return;
	}
	assertSlotId(slotId);
	localStorage.setItem(ACTIVE_SLOT_KEY, String(slotId));
}
