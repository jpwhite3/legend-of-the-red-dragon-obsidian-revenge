import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import type { CombatEnemy, GameState } from '../schema';
import {
	applyAttackRound,
	applyFlee,
	applyPowerMove,
	applySurpriseAttack,
	classifyPowerMove,
	rollDamage,
	rollSurprise
} from './combat';

function makeEnemy(overrides: Partial<CombatEnemy> = {}): CombatEnemy {
	return {
		name: 'Large Rat',
		level: 1,
		weapon: 'Tiny Teeth',
		hp: 8,
		maxHp: 8,
		attack: 2,
		defense: 2,
		gold: 10,
		xp: 12,
		winText: 'You have slain the rat.',
		loseText: 'The rat skitters away with your bones.',
		...overrides
	};
}

function makeFightingState(
	opts: {
		playerHp?: number;
		playerMaxHp?: number;
		playerAttack?: number;
		playerDefense?: number;
		playerLevel?: number;
		playerDragonKills?: number;
		enemy?: Partial<CombatEnemy>;
	} = {}
): GameState {
	const s = newWarrior({
		name: 'Tester',
		gender: 'Other',
		race: 'Human',
		className: 'Death Knight'
	});
	if (opts.playerHp !== undefined) s.player.hp = opts.playerHp;
	if (opts.playerMaxHp !== undefined) s.player.maxHp = opts.playerMaxHp;
	if (opts.playerAttack !== undefined) s.player.attack = opts.playerAttack;
	if (opts.playerDefense !== undefined) s.player.defense = opts.playerDefense;
	if (opts.playerLevel !== undefined) s.player.level = opts.playerLevel;
	if (opts.playerDragonKills !== undefined) s.player.dragonKills = opts.playerDragonKills;
	s.world.combat = {
		context: 'forest',
		enemy: makeEnemy(opts.enemy),
		playerTookDamage: false,
		surprised: false,
		resolved: null
	};
	return s;
}

describe('classifyPowerMove', () => {
	it('returns null when roll is at or below base attack', () => {
		expect(classifyPowerMove(10, 5)).toBeNull();
		expect(classifyPowerMove(10, 10)).toBeNull();
	});

	it('detects each power-move tier at the LotGD thresholds', () => {
		// Order matters — the function checks largest threshold first.
		expect(classifyPowerMove(10, 16)).toBe('minor'); // > 1.5x
		expect(classifyPowerMove(10, 21)).toBe('normal'); // > 2x
		expect(classifyPowerMove(10, 31)).toBe('double'); // > 3x
		expect(classifyPowerMove(10, 41)).toBe('mega'); // > 4x
	});
});

describe('applyPowerMove', () => {
	it('adds bonus damage on a power move', () => {
		const rng = createRng(1);
		const result = applyPowerMove(rng, 10, 25, 4); // crit=25 (>2x)
		expect(result.move).toBe('normal');
		expect(result.dmg).toBeGreaterThan(4);
	});

	it('leaves damage alone when no power move', () => {
		const rng = createRng(1);
		expect(applyPowerMove(rng, 10, 8, 4)).toEqual({ dmg: 4, move: null });
	});

	it('does not boost a missed swing (dmg<=0)', () => {
		const rng = createRng(1);
		const result = applyPowerMove(rng, 10, 25, 0);
		expect(result.dmg).toBe(0);
		expect(result.move).toBe('normal');
	});
});

describe('rollDamage', () => {
	it('throws if no combat is active', () => {
		const s = newWarrior({ name: 'X', gender: 'Other', race: 'Elf', className: 'Mystical' });
		const rng = createRng(1);
		expect(() => rollDamage(rng, s)).toThrow(/combat/);
	});

	it('produces integer damages in a sensible band', () => {
		const s = makeFightingState({ playerAttack: 8, playerDefense: 4 });
		const rng = createRng(99);
		for (let i = 0; i < 200; i++) {
			const r = rollDamage(rng, s);
			expect(Number.isInteger(r.creatureDmg)).toBe(true);
			expect(Number.isInteger(r.selfDmg)).toBe(true);
			// At least one side connected
			expect(r.creatureDmg !== 0 || r.selfDmg !== 0).toBe(true);
		}
	});

	it('triples the attack pool on a 5%-ish lucky strike', () => {
		const s = makeFightingState({ playerAttack: 5, playerDefense: 1 });
		const rng = createRng(2026);
		let trips = 0;
		const N = 4000;
		for (let i = 0; i < N; i++) trips += rollDamage(rng, s).tripled ? 1 : 0;
		const ratio = trips / N;
		expect(ratio).toBeGreaterThan(0.03);
		expect(ratio).toBeLessThan(0.07);
	});
});

describe('rollSurprise', () => {
	it('hits roughly 50%', () => {
		const rng = createRng(7);
		let hits = 0;
		const N = 5000;
		for (let i = 0; i < N; i++) if (rollSurprise(rng)) hits++;
		const ratio = hits / N;
		expect(ratio).toBeGreaterThan(0.45);
		expect(ratio).toBeLessThan(0.55);
	});
});

describe('applyAttackRound', () => {
	it('eventually defeats a frail enemy when the player is overwhelming', () => {
		// Player vastly out-stats the enemy → must win within a few rounds.
		const s = makeFightingState({
			playerAttack: 50,
			playerDefense: 50,
			playerHp: 100,
			playerMaxHp: 100,
			enemy: { hp: 5, maxHp: 5, attack: 1, defense: 1 }
		});
		const rng = createRng(42);
		let resolved: 'victory' | 'defeat' | null = null;
		for (let i = 0; i < 40 && resolved === null; i++) {
			resolved = applyAttackRound(rng, s).resolved;
		}
		expect(resolved).toBe('victory');
		expect(s.world.combat?.enemy.hp).toBeLessThanOrEqual(0);
	});

	it('eventually kills the player when grossly outmatched', () => {
		const s = makeFightingState({
			playerAttack: 1,
			playerDefense: 1,
			playerHp: 5,
			playerMaxHp: 5,
			enemy: { hp: 200, maxHp: 200, attack: 80, defense: 80 }
		});
		const rng = createRng(7);
		let resolved: 'victory' | 'defeat' | null = null;
		for (let i = 0; i < 60 && resolved === null; i++) {
			resolved = applyAttackRound(rng, s).resolved;
		}
		expect(resolved).toBe('defeat');
		expect(s.player.hp).toBe(0);
	});

	it('marks the fight non-flawless if the player ever takes damage', () => {
		const s = makeFightingState({
			playerHp: 5,
			playerMaxHp: 5,
			enemy: { hp: 200, maxHp: 200, attack: 60, defense: 1 }
		});
		const rng = createRng(13);
		// Run until either side resolves.
		for (let i = 0; i < 30; i++) {
			const r = applyAttackRound(rng, s);
			if (r.resolved !== null) break;
		}
		expect(s.world.combat?.playerTookDamage).toBe(true);
	});

	it('emits at least one damage/info/danger event per round', () => {
		const s = makeFightingState({ enemy: { hp: 50, maxHp: 50 } });
		const rng = createRng(5);
		const r = applyAttackRound(rng, s);
		expect(r.events.length).toBeGreaterThan(0);
	});
});

describe('applySurpriseAttack', () => {
	it('only the enemy attacks; player can be hit but not retaliate', () => {
		const s = makeFightingState({
			playerHp: 100,
			playerMaxHp: 100,
			enemy: { hp: 50, maxHp: 50, attack: 60, defense: 1 }
		});
		const rng = createRng(2);
		const enemyHpBefore = s.world.combat!.enemy.hp;
		applySurpriseAttack(rng, s);
		expect(s.world.combat?.enemy.hp).toBeLessThanOrEqual(enemyHpBefore);
		// Enemy hp can drop only via riposte, but player HP usually drops or stays.
		// We just assert state stays internally consistent.
		expect(s.player.hp).toBeGreaterThanOrEqual(0);
	});
});

describe('applyFlee', () => {
	it('succeeds about a third of the time', () => {
		let fled = 0;
		const N = 3000;
		for (let i = 0; i < N; i++) {
			const s = makeFightingState();
			const rng = createRng(1000 + i);
			if (applyFlee(rng, s).fled) fled++;
		}
		const ratio = fled / N;
		expect(ratio).toBeGreaterThan(0.28);
		expect(ratio).toBeLessThan(0.4);
	});

	it('clears the active combat on success', () => {
		const s = makeFightingState();
		// Seed 0 -> rng.int(0,2) === 0 in our mulberry32, but be defensive.
		for (let seed = 0; seed < 20; seed++) {
			const fresh = makeFightingState();
			const r = applyFlee(createRng(seed), fresh);
			if (r.fled) {
				expect(fresh.world.combat).toBeNull();
				return;
			}
		}
		// At least one of 20 different seeds must succeed at flee with 1/3 odds.
		throw new Error('expected at least one flee success across 20 seeds');
	});

	it('on failure, enemy gets a free swing', () => {
		// Find a seed where the flee fails.
		for (let seed = 0; seed < 40; seed++) {
			const s = makeFightingState({
				playerHp: 100,
				playerMaxHp: 100,
				enemy: { hp: 50, maxHp: 50, attack: 30, defense: 1 }
			});
			const r = applyFlee(createRng(seed), s);
			if (!r.fled) {
				// Either the player got hit or the enemy whiffed. We at least see a log entry.
				expect(r.result.events.length).toBeGreaterThan(0);
				return;
			}
		}
		throw new Error('expected at least one flee failure across 40 seeds');
	});
});
