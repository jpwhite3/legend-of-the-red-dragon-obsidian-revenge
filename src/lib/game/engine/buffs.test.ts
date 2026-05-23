import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import type { Buff } from '../schema';
import { applyBuff, clearAllBuffs, hasBuffFromSource, removeBuffById } from './buffs';

const fresh = () =>
	newWarrior({ name: 'A', gender: 'Female', race: 'Human', className: 'Mystical' });

const sethBuff: Buff = {
	id: 'seth-song:protection',
	label: "Seth's Protection",
	source: 'seth-song',
	atkDelta: 0,
	defDelta: 2,
	maxHpDelta: 0
};

const fairyBuff: Buff = {
	id: 'fairy:vigour',
	label: 'Fairy Vigour',
	source: 'fairies',
	atkDelta: 1,
	defDelta: 1,
	maxHpDelta: 5
};

describe('applyBuff', () => {
	it('folds the deltas into the player and stores the buff', () => {
		const s = fresh();
		const beforeAtk = s.player.attack;
		const beforeDef = s.player.defense;
		const beforeMaxHp = s.player.maxHp;
		applyBuff(s, fairyBuff);
		expect(s.player.attack).toBe(beforeAtk + 1);
		expect(s.player.defense).toBe(beforeDef + 1);
		expect(s.player.maxHp).toBe(beforeMaxHp + 5);
		expect(s.player.buffs).toHaveLength(1);
	});

	it('replaces a buff of the same id (no double-stack)', () => {
		const s = fresh();
		applyBuff(s, sethBuff);
		applyBuff(s, sethBuff);
		expect(s.player.buffs).toHaveLength(1);
		expect(s.player.defense).toBe(3); // base 1 + 2
	});

	it('leaves HP within [hp, maxHp] when grant raises maxHp', () => {
		const s = fresh();
		s.player.hp = s.player.maxHp;
		applyBuff(s, fairyBuff);
		expect(s.player.hp).toBe(s.player.maxHp);
	});
});

describe('removeBuffById', () => {
	it('reverses the deltas and removes the buff', () => {
		const s = fresh();
		const baseAtk = s.player.attack;
		const baseDef = s.player.defense;
		const baseMaxHp = s.player.maxHp;
		applyBuff(s, fairyBuff);
		removeBuffById(s, fairyBuff.id);
		expect(s.player.attack).toBe(baseAtk);
		expect(s.player.defense).toBe(baseDef);
		expect(s.player.maxHp).toBe(baseMaxHp);
		expect(s.player.buffs).toHaveLength(0);
	});

	it('clamps hp to the new maxHp when reversing a maxHp buff', () => {
		const s = fresh();
		applyBuff(s, fairyBuff);
		s.player.hp = s.player.maxHp;
		removeBuffById(s, fairyBuff.id);
		expect(s.player.hp).toBe(s.player.maxHp);
	});

	it('is a no-op for unknown ids', () => {
		const s = fresh();
		removeBuffById(s, 'nope');
		expect(s.player.buffs).toHaveLength(0);
	});
});

describe('clearAllBuffs', () => {
	it('reverses every active buff and clears the list', () => {
		const s = fresh();
		const baseAtk = s.player.attack;
		const baseDef = s.player.defense;
		const baseMaxHp = s.player.maxHp;
		applyBuff(s, sethBuff);
		applyBuff(s, fairyBuff);
		clearAllBuffs(s);
		expect(s.player.buffs).toHaveLength(0);
		expect(s.player.attack).toBe(baseAtk);
		expect(s.player.defense).toBe(baseDef);
		expect(s.player.maxHp).toBe(baseMaxHp);
	});
});

describe('hasBuffFromSource', () => {
	it('returns true when at least one buff has the source', () => {
		const s = fresh();
		applyBuff(s, sethBuff);
		expect(hasBuffFromSource(s, 'seth-song')).toBe(true);
		expect(hasBuffFromSource(s, 'fairies')).toBe(false);
	});
});
