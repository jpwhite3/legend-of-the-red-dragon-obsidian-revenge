import { SAVE_SCHEMA_VERSION } from './constants';
import { GameStateSchema, type GameState } from './schema';

/**
 * Save migration registry.
 *
 * Each migration takes the previous version's blob and returns the next.
 * Migrations are *unsafe* (input may be malformed) — they should be defensive
 * but lossy is acceptable. After the chain runs, the final state is validated
 * against the current Zod schema.
 *
 * To add a migration when the schema changes:
 *   1. Bump `SAVE_SCHEMA_VERSION` in constants.ts.
 *   2. Push a fn under MIGRATIONS keyed on the *from* version.
 */

type RawSave = Record<string, unknown> & { meta?: { schemaVersion?: unknown } };

type Migration = (prev: RawSave) => RawSave;

/**
 * v1 → v2: Phase 14 split mature content into a per-warrior consent flag on
 * the meta slice plus a new IGM slice for the Cavern Women sub-area. Older
 * saves were created before any 18+ affirmation existed, so we explicitly
 * default consent off — the player must start a new warrior to enable.
 */
const migrateV1toV2: Migration = (prev) => {
	const meta = (prev.meta ?? {}) as Record<string, unknown>;
	const igm = (prev.igm ?? {}) as Record<string, unknown>;
	const daily = (prev.daily ?? {}) as Record<string, unknown>;
	return {
		...prev,
		meta: {
			...meta,
			schemaVersion: 2,
			adultConsent: false,
			adultConsentAt: null
		},
		daily: {
			...daily,
			pendingTurnBonus: 0
		},
		igm: {
			...igm,
			cavernWomen: { visitsToday: 0, flags: [] }
		}
	};
};

const MIGRATIONS: Record<number, Migration> = {
	1: migrateV1toV2
};

export class MigrationError extends Error {
	constructor(message: string, options?: { cause?: unknown }) {
		super(message, options);
		this.name = 'MigrationError';
	}
}

/** Read the schema version off a raw save blob, defaulting to 0 (= "pre-versioning"). */
export function readSchemaVersion(raw: unknown): number {
	if (raw && typeof raw === 'object') {
		const meta = (raw as { meta?: { schemaVersion?: unknown } }).meta;
		if (meta && typeof meta.schemaVersion === 'number') return meta.schemaVersion;
	}
	return 0;
}

/**
 * Migrate a raw save blob (from disk) up to the current schema version,
 * then validate it against the Zod schema.
 *
 * Throws MigrationError if no migration chain exists or validation fails.
 */
export function migrate(raw: unknown): GameState {
	const startVersion = readSchemaVersion(raw);

	if (startVersion > SAVE_SCHEMA_VERSION) {
		throw new MigrationError(
			`Save was written with schema v${startVersion}, but this build only knows v${SAVE_SCHEMA_VERSION}. Update the app.`
		);
	}

	let current: RawSave = (raw ?? {}) as RawSave;
	for (let v = startVersion; v < SAVE_SCHEMA_VERSION; v++) {
		const fn = MIGRATIONS[v];
		if (!fn) {
			throw new MigrationError(
				`No migration registered from v${v} to v${v + 1}. The save is unrecoverable on this build.`
			);
		}
		try {
			current = fn(current);
		} catch (cause) {
			throw new MigrationError(`Migration v${v} → v${v + 1} threw`, { cause });
		}
	}

	const result = GameStateSchema.safeParse(current);
	if (!result.success) {
		throw new MigrationError(`Save failed schema validation: ${result.error.message}`, {
			cause: result.error
		});
	}
	return result.data;
}
