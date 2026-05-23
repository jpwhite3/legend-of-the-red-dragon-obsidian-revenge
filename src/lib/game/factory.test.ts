import { describe, expect, it } from 'vitest';
import { GameStateSchema } from './schema';
import { newWarrior, newId } from './factory';

describe('newWarrior', () => {
	it('produces a state that validates against the live schema', () => {
		const state = newWarrior({
			name: 'Aragorn',
			gender: 'Male',
			race: 'Human',
			className: 'Death Knight'
		});
		const result = GameStateSchema.safeParse(state);
		if (!result.success) {
			throw new Error(`Validation failed:\n${JSON.stringify(result.error.format(), null, 2)}`);
		}
	});

	it('starts at level 1, day 1, alive, with stock equipment', () => {
		const state = newWarrior({
			name: 'Eowyn',
			gender: 'Female',
			race: 'Human',
			className: 'Mystical'
		});
		expect(state.player.level).toBe(1);
		expect(state.player.alive).toBe(true);
		expect(state.player.weaponName).toBe('Fists');
		expect(state.player.armorName).toBe('T-Shirt');
		expect(state.player.gold).toBe(50);
		expect(state.player.hp).toBe(state.player.maxHp);
		expect(state.daily.day).toBe(1);
		expect(state.quest.redDragonDefeated).toBe(false);
		expect(state.quest.obsidianDefeated).toBe(false);
		expect(state.quest.plotPoints).toEqual([]);
	});

	it('records the warrior arrival in the log', () => {
		const state = newWarrior({
			name: 'Bilbo',
			gender: 'Male',
			race: 'Hobbit',
			className: 'Thieving'
		});
		expect(state.log).toHaveLength(1);
		expect(state.log[0]!.text).toContain('Bilbo');
		expect(state.log[0]!.text).toContain('hobbit');
		expect(state.log[0]!.text).toContain('thieving');
	});

	it('seeds RNG state and rngSeed identically at start', () => {
		const state = newWarrior({
			name: 'Test',
			gender: 'Other',
			race: 'Elf',
			className: 'Mystical'
		});
		expect(state.world.rngSeed).toBe(state.world.rngState);
		expect(state.world.rngSeed).toBeGreaterThanOrEqual(0);
		expect(state.world.rngSeed).toBeLessThanOrEqual(0xffffffff);
	});

	it('uses Date.now() for createdAt by default', () => {
		const before = Date.now();
		const state = newWarrior({
			name: 'T',
			gender: 'Male',
			race: 'Dwarf',
			className: 'Death Knight'
		});
		const after = Date.now();
		expect(state.meta.createdAt).toBeGreaterThanOrEqual(before);
		expect(state.meta.createdAt).toBeLessThanOrEqual(after);
	});

	it('respects an explicit `now`', () => {
		const state = newWarrior(
			{ name: 'T', gender: 'Male', race: 'Dwarf', className: 'Death Knight' },
			1_700_000_000_000
		);
		expect(state.meta.createdAt).toBe(1_700_000_000_000);
		expect(state.meta.lastPlayedAt).toBe(1_700_000_000_000);
	});

	it('defaults adultConsent to false and leaves adultConsentAt null', () => {
		const state = newWarrior({
			name: 'Modest',
			gender: 'Female',
			race: 'Human',
			className: 'Mystical'
		});
		expect(state.meta.adultConsent).toBe(false);
		expect(state.meta.adultConsentAt).toBeNull();
	});

	it('stamps adultConsent and adultConsentAt when the seed opts in', () => {
		const state = newWarrior(
			{
				name: 'Bold',
				gender: 'Other',
				race: 'Half-Orc',
				className: 'Death Knight',
				adultConsent: true
			},
			1_700_000_000_000
		);
		expect(state.meta.adultConsent).toBe(true);
		expect(state.meta.adultConsentAt).toBe(1_700_000_000_000);
	});

	it('initialises the cavernWomen IGM slice empty', () => {
		const state = newWarrior({
			name: 'Test',
			gender: 'Male',
			race: 'Human',
			className: 'Thieving'
		});
		expect(state.igm.cavernWomen).toEqual({ visitsToday: 0, flags: [] });
	});
});

describe('newId', () => {
	it('returns a uuid-shaped string', () => {
		const id = newId();
		expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
	});

	it('returns a unique id every call', () => {
		const ids = new Set(Array.from({ length: 1000 }, () => newId()));
		expect(ids.size).toBe(1000);
	});
});
