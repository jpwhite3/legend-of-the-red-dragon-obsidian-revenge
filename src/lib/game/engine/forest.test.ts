import { describe, expect, it } from 'vitest';
import { CREATURES } from '$lib/content';
import { TURNS_PER_DAY } from '../constants';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import type { GameState } from '../schema';
import {
	creatureToEnemy,
	dismissCombat,
	handleDefeat,
	handleVictory,
	searchForest
} from './forest';

function freshState(): GameState {
	return newWarrior({
		name: 'Tester',
		gender: 'Other',
		race: 'Human',
		className: 'Death Knight'
	});
}

describe('searchForest', () => {
	it('refuses to search with zero turns left', () => {
		const s = freshState();
		s.daily.turns = 0;
		const out = searchForest(createRng(1), s);
		expect(out.kind).toBe('no-turns');
		expect(s.daily.turns).toBe(0);
	});

	it('refuses to search while in active combat', () => {
		const s = freshState();
		s.world.combat = {
			context: 'forest',
			enemy: creatureToEnemy(CREATURES[0]!),
			playerTookDamage: false,
			surprised: false,
			resolved: null
		};
		expect(() => searchForest(createRng(1), s)).toThrow(/combat/);
	});

	it('refuses to search for a dead player', () => {
		const s = freshState();
		s.player.alive = false;
		expect(() => searchForest(createRng(1), s)).toThrow(/dead/);
	});

	it('decrements turns by exactly one', () => {
		const s = freshState();
		s.daily.turns = TURNS_PER_DAY;
		searchForest(createRng(2026), s);
		expect(s.daily.turns).toBe(TURNS_PER_DAY - 1);
	});

	it('produces only events or encounters across 200 trials', () => {
		const seen = { event: 0, encounter: 0 };
		for (let i = 0; i < 200; i++) {
			const s = freshState();
			const out = searchForest(createRng(1000 + i), s);
			if (out.kind === 'event') seen.event++;
			else if (out.kind === 'encounter') seen.encounter++;
			else throw new Error(`unexpected outcome ${out.kind}`);
		}
		expect(seen.event).toBeGreaterThan(0);
		expect(seen.encounter).toBeGreaterThan(0);
		// 15% events expected; allow generous noise band.
		const ratio = seen.event / 200;
		expect(ratio).toBeGreaterThan(0.05);
		expect(ratio).toBeLessThan(0.3);
	});

	it('encounter spawns a creature in the level window and writes combat state', () => {
		// Try seeds until we get an encounter, then assert level alignment.
		for (let seed = 0; seed < 200; seed++) {
			const s = freshState();
			const out = searchForest(createRng(seed), s);
			if (out.kind !== 'encounter') continue;
			expect(out.enemy.level).toBeGreaterThanOrEqual(1);
			expect(out.enemy.level).toBeLessThanOrEqual(2);
			expect(s.world.combat).not.toBeNull();
			expect(s.world.combat!.context).toBe('forest');
			expect(s.daily.forestFights).toBe(1);
			return;
		}
		throw new Error('no encounter in 200 seeds');
	});
});

describe('handleVictory', () => {
	it('grants xp and at-most enemy.gold of gold', () => {
		const s = freshState();
		s.world.combat = {
			context: 'forest',
			enemy: { ...creatureToEnemy(CREATURES[0]!), gold: 50, xp: 30, hp: 0, maxHp: 8 },
			playerTookDamage: true, // not flawless
			surprised: false,
			resolved: null
		};
		const goldBefore = s.player.gold;
		const xpBefore = s.player.xp;
		const reward = handleVictory(createRng(1), s);
		expect(reward.gold).toBeGreaterThanOrEqual(0);
		expect(reward.gold).toBeLessThanOrEqual(50);
		expect(reward.xp).toBe(30);
		expect(s.player.gold).toBe(goldBefore + reward.gold);
		expect(s.player.xp).toBe(xpBefore + reward.xp);
		expect(s.world.combat?.resolved).toBe('victory');
	});

	it('flawless fight against a STRICTLY higher-level foe grants an extra turn', () => {
		const s = freshState();
		s.daily.turns = 5;
		s.player.level = 1;
		s.world.combat = {
			context: 'forest',
			enemy: {
				...creatureToEnemy(CREATURES[0]!),
				gold: 0,
				xp: 0,
				hp: 0,
				maxHp: 8,
				level: 2
			},
			playerTookDamage: false,
			surprised: false,
			resolved: null
		};
		const reward = handleVictory(createRng(7), s);
		expect(reward.flawlessExtraTurn).toBe(true);
		expect(s.daily.turns).toBe(6);
		expect(s.daily.flawlessRefunds).toBe(1);
	});

	it('flawless fight against an EQUAL-level foe does NOT grant an extra turn', () => {
		const s = freshState();
		s.daily.turns = 5;
		s.player.level = 1;
		s.world.combat = {
			context: 'forest',
			enemy: {
				...creatureToEnemy(CREATURES[0]!),
				gold: 0,
				xp: 0,
				hp: 0,
				maxHp: 8,
				level: 1
			},
			playerTookDamage: false,
			surprised: false,
			resolved: null
		};
		const reward = handleVictory(createRng(7), s);
		expect(reward.flawlessExtraTurn).toBe(false);
		expect(s.daily.turns).toBe(5);
	});

	it('flawless fight against a weaker foe does NOT grant an extra turn', () => {
		const s = freshState();
		s.daily.turns = 5;
		s.player.level = 5;
		s.world.combat = {
			context: 'forest',
			enemy: { ...creatureToEnemy(CREATURES[0]!), gold: 0, xp: 0, hp: 0, maxHp: 8, level: 1 },
			playerTookDamage: false,
			surprised: false,
			resolved: null
		};
		const reward = handleVictory(createRng(7), s);
		expect(reward.flawlessExtraTurn).toBe(false);
		expect(s.daily.turns).toBe(5);
	});

	it('caps flawless refunds at FLAWLESS_REFUND_CAP_PER_DAY', () => {
		const s = freshState();
		s.daily.turns = 0;
		s.player.level = 1;
		s.daily.flawlessRefunds = 3; // already at cap
		s.world.combat = {
			context: 'forest',
			enemy: {
				...creatureToEnemy(CREATURES[0]!),
				gold: 0,
				xp: 0,
				hp: 0,
				maxHp: 8,
				level: 5
			},
			playerTookDamage: false,
			surprised: false,
			resolved: null
		};
		const reward = handleVictory(createRng(7), s);
		expect(reward.flawlessExtraTurn).toBe(false);
		expect(s.daily.turns).toBe(0);
		expect(s.daily.flawlessRefunds).toBe(3);
	});

	it('does NOT refund turns from cavern-context flawless wins', () => {
		const s = freshState();
		s.daily.turns = 5;
		s.player.level = 1;
		s.world.combat = {
			context: 'cavern',
			enemy: {
				...creatureToEnemy(CREATURES[0]!),
				gold: 0,
				xp: 0,
				hp: 0,
				maxHp: 8,
				level: 5
			},
			playerTookDamage: false,
			surprised: false,
			resolved: null
		};
		const reward = handleVictory(createRng(7), s);
		expect(reward.flawlessExtraTurn).toBe(false);
		expect(s.daily.turns).toBe(5);
		expect(s.daily.flawlessRefunds).toBe(0);
	});

	it('revives the player to 1 HP if a riposte ended them on the killing blow', () => {
		const s = freshState();
		s.player.hp = 0;
		s.world.combat = {
			context: 'forest',
			enemy: { ...creatureToEnemy(CREATURES[0]!), gold: 0, xp: 0, hp: 0, maxHp: 8 },
			playerTookDamage: true,
			surprised: false,
			resolved: null
		};
		handleVictory(createRng(1), s);
		expect(s.player.hp).toBe(1);
	});
});

describe('handleDefeat', () => {
	it('zeros gold, drops 10% xp, and sets alive=false', () => {
		const s = freshState();
		s.player.xp = 1000;
		s.player.gold = 250;
		s.world.combat = {
			context: 'forest',
			enemy: creatureToEnemy(CREATURES[0]!),
			playerTookDamage: true,
			surprised: false,
			resolved: null
		};
		const penalty = handleDefeat(s);
		expect(penalty.goldLost).toBe(250);
		expect(penalty.xpLost).toBe(100);
		expect(s.player.gold).toBe(0);
		expect(s.player.xp).toBe(900);
		expect(s.player.alive).toBe(false);
		expect(s.player.hp).toBe(0);
		expect(s.world.combat?.resolved).toBe('defeat');
	});
});

describe('dismissCombat', () => {
	it('clears the active combat record', () => {
		const s = freshState();
		s.world.combat = {
			context: 'forest',
			enemy: creatureToEnemy(CREATURES[0]!),
			playerTookDamage: false,
			surprised: false,
			resolved: 'victory'
		};
		dismissCombat(s);
		expect(s.world.combat).toBeNull();
	});
});
