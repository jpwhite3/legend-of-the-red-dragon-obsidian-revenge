import { describe, expect, it } from 'vitest';
import { newWarrior } from './factory';
import { migrate, MigrationError, readSchemaVersion } from './migrate';

describe('readSchemaVersion', () => {
	it('returns 0 for an empty/non-object input', () => {
		expect(readSchemaVersion(null)).toBe(0);
		expect(readSchemaVersion(undefined)).toBe(0);
		expect(readSchemaVersion(42)).toBe(0);
		expect(readSchemaVersion({})).toBe(0);
		expect(readSchemaVersion({ meta: {} })).toBe(0);
	});

	it('returns the schemaVersion when present', () => {
		expect(readSchemaVersion({ meta: { schemaVersion: 3 } })).toBe(3);
	});
});

describe('migrate', () => {
	it('round-trips a fresh current-version save unchanged', () => {
		const state = newWarrior({
			name: 'Current',
			gender: 'Male',
			race: 'Human',
			className: 'Death Knight'
		});
		const result = migrate(state);
		expect(result).toEqual(state);
	});

	it('migrates a v1 save to v2 with adultConsent=false and cavernWomen empty', () => {
		const fresh = newWarrior({
			name: 'Legacy',
			gender: 'Female',
			race: 'Elf',
			className: 'Mystical'
		});
		// Build a synthetic v1 blob by stripping the v2-only fields.
		const v1: Record<string, unknown> = {
			...fresh,
			meta: {
				id: fresh.meta.id,
				createdAt: fresh.meta.createdAt,
				lastPlayedAt: fresh.meta.lastPlayedAt,
				totalPlayMs: fresh.meta.totalPlayMs,
				schemaVersion: 1
			},
			igm: {
				violetsCottage: fresh.igm.violetsCottage,
				baraksHouse: fresh.igm.baraksHouse,
				lordCavern: fresh.igm.lordCavern,
				pawnShop: fresh.igm.pawnShop,
				forestOuthouse: fresh.igm.forestOuthouse
				// cavernWomen omitted on purpose — that's what the migration must fill in.
			}
		};
		const result = migrate(v1);
		expect(result.meta.schemaVersion).toBe(2);
		expect(result.meta.adultConsent).toBe(false);
		expect(result.meta.adultConsentAt).toBeNull();
		expect(result.igm.cavernWomen).toEqual({ visitsToday: 0, flags: [] });
	});

	it('rejects a save written with a future schema', () => {
		const state = newWarrior({
			name: 'Future',
			gender: 'Female',
			race: 'Elf',
			className: 'Mystical'
		});
		const futureBlob = { ...state, meta: { ...state.meta, schemaVersion: 99 } };
		expect(() => migrate(futureBlob)).toThrow(MigrationError);
	});

	it('rejects a save with no migration registered for its version', () => {
		// schemaVersion 0 → current target with no migration registered.
		// This should error since we have no v0→v1 migration on file.
		expect(() => migrate({ meta: { schemaVersion: 0 } })).toThrow(MigrationError);
	});

	it('rejects a structurally invalid save at the current version', () => {
		const broken = {
			meta: {
				schemaVersion: 2,
				id: 'not-a-uuid',
				createdAt: 0,
				lastPlayedAt: 0,
				totalPlayMs: 0,
				adultConsent: false,
				adultConsentAt: null
			}
			// other top-level fields missing on purpose
		};
		expect(() => migrate(broken)).toThrow(MigrationError);
	});
});
