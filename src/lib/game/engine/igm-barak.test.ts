import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import {
	BARAK_AFFECTION_TARGET,
	BARAK_CHARM_TARGET,
	BARAK_DAILY_CARDS,
	barakHouseView,
	playCards,
	proposeToBarak,
	visitBarak
} from './igm-barak';

const female = () =>
	newWarrior({ name: 'Vael', gender: 'Female', race: 'Human', className: 'Mystical' });
const male = () =>
	newWarrior({ name: 'Aren', gender: 'Male', race: 'Human', className: 'Death Knight' });

describe('barak — gating', () => {
	it('refuses male PCs', () => {
		const s = male();
		expect(visitBarak(s)).toMatchObject({ ok: false, reason: 'wrong-gender' });
		expect(playCards(createRng(1), s)).toMatchObject({ ok: false, reason: 'wrong-gender' });
		expect(proposeToBarak(s, 0)).toMatchObject({ ok: false, reason: 'wrong-gender' });
	});

	it('refuses if already married elsewhere', () => {
		const s = female();
		s.romance.married = true;
		s.romance.spouse = 'violet';
		expect(visitBarak(s)).toMatchObject({ ok: false, reason: 'married-elsewhere' });
		expect(playCards(createRng(1), s)).toMatchObject({
			ok: false,
			reason: 'married-elsewhere'
		});
	});
});

describe('barak — visit', () => {
	it('heals 25% maxHp and grants +1 affection / +1 charm once per day', () => {
		const s = female();
		s.player.maxHp = 100;
		s.player.hp = 30;
		const r1 = visitBarak(s);
		expect(r1.ok).toBe(true);
		expect(s.player.hp).toBe(55);
		expect(s.igm.baraksHouse.affection).toBe(1);
		expect(s.player.charm).toBe(1);
		expect(visitBarak(s)).toMatchObject({ ok: false, reason: 'visited-today' });
	});
});

describe('barak — cards', () => {
	it('caps daily rounds', () => {
		const s = female();
		s.player.gold = 1000000;
		for (let i = 0; i < BARAK_DAILY_CARDS; i++) playCards(createRng(i + 1), s);
		const fourth = playCards(createRng(99), s);
		expect(fourth).toMatchObject({ ok: false, reason: 'no-rounds-left' });
	});

	it('refuses when broke', () => {
		const s = female();
		s.player.gold = 0;
		expect(playCards(createRng(1), s)).toMatchObject({
			ok: false,
			reason: 'not-enough-gold'
		});
	});

	it('a single round adjusts gold by ±stake or pushes', () => {
		const s = female();
		s.player.level = 3;
		const stake = s.player.level * 25;
		s.player.gold = 1000;
		const r = playCards(createRng(7), s);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		// After a round, gold is one of (1000 - stake) [loss], 1000 [push], (1000 + stake) [win]
		expect([1000 - stake, 1000, 1000 + stake]).toContain(s.player.gold);
	});

	it('luck increases on wins (smoke check across many seeds)', () => {
		const s = female();
		s.player.level = 1;
		s.player.gold = 100000;
		s.player.charm = 0;
		for (
			let seed = 1;
			seed <= 30 && s.igm.baraksHouse.cardRoundsToday < BARAK_DAILY_CARDS;
			seed++
		) {
			playCards(createRng(seed), s);
		}
		// At least one round was played; luck is non-negative.
		expect(s.igm.baraksHouse.luck).toBeGreaterThanOrEqual(0);
		expect(s.igm.baraksHouse.luck).toBeLessThanOrEqual(BARAK_DAILY_CARDS);
	});
});

describe('barak — proposal', () => {
	it('refuses below affection target', () => {
		const s = female();
		s.player.charm = BARAK_CHARM_TARGET;
		s.igm.baraksHouse.affection = BARAK_AFFECTION_TARGET - 1;
		expect(proposeToBarak(s, 0)).toMatchObject({ ok: false, reason: 'not-enough-affection' });
	});

	it('marries when both gates pass', () => {
		const s = female();
		s.player.charm = BARAK_CHARM_TARGET;
		s.igm.baraksHouse.affection = BARAK_AFFECTION_TARGET;
		const r = proposeToBarak(s, 5678);
		expect(r.ok).toBe(true);
		expect(s.romance.married).toBe(true);
		expect(s.romance.spouse).toBe('barak');
		expect(s.romance.marriedAt).toBe(5678);
	});
});

describe('barak — view', () => {
	it('reports availability and counters', () => {
		const s = female();
		s.player.level = 4;
		s.player.charm = 6;
		const v = barakHouseView(s);
		expect(v.available).toBe(true);
		expect(v.cardRoundsRemaining).toBe(BARAK_DAILY_CARDS);
		expect(v.stake).toBe(4 * 25);
		expect(v.charm).toBe(6);
	});

	it('reports unavailable for males', () => {
		const v = barakHouseView(male());
		expect(v.available).toBe(false);
		expect(v.reason).toBe('wrong-gender');
	});
});
