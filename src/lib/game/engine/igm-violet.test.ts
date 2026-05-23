import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import {
	giveGift,
	proposeToViolet,
	violetCottageView,
	visitVioletCottage,
	VIOLET_AFFECTION_TARGET,
	VIOLET_CHARM_TARGET
} from './igm-violet';

const male = () =>
	newWarrior({ name: 'Aren', gender: 'Male', race: 'Human', className: 'Death Knight' });
const female = () =>
	newWarrior({ name: 'Aris', gender: 'Female', race: 'Human', className: 'Mystical' });

describe('violet — gating', () => {
	it('refuses female PCs', () => {
		const s = female();
		expect(visitVioletCottage(s)).toMatchObject({ ok: false, reason: 'wrong-gender' });
		expect(giveGift(s, 'flower')).toMatchObject({ ok: false, reason: 'wrong-gender' });
		expect(proposeToViolet(s, 0)).toMatchObject({ ok: false, reason: 'wrong-gender' });
	});

	it('refuses if married elsewhere', () => {
		const s = male();
		s.romance.married = true;
		s.romance.spouse = 'seth';
		expect(visitVioletCottage(s)).toMatchObject({ ok: false, reason: 'married-elsewhere' });
		expect(giveGift(s, 'flower')).toMatchObject({ ok: false, reason: 'married-elsewhere' });
	});
});

describe('violet — visit', () => {
	it('heals 25% maxHp and grants +1 affection / +1 charm once per day', () => {
		const s = male();
		s.player.maxHp = 100;
		s.player.hp = 50;
		const r1 = visitVioletCottage(s);
		expect(r1.ok).toBe(true);
		expect(s.player.hp).toBe(75);
		expect(s.igm.violetsCottage.affection).toBe(1);
		expect(s.player.charm).toBe(1);
		const r2 = visitVioletCottage(s);
		expect(r2).toMatchObject({ ok: false, reason: 'visited-today' });
	});
});

describe('violet — gifts', () => {
	it("charges gold and grants the gift's affection", () => {
		const s = male();
		s.player.gold = 5000;
		const r = giveGift(s, 'jewelry');
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(s.player.gold).toBe(5000 - 1500);
		expect(s.igm.violetsCottage.affection).toBe(7);
		expect(s.igm.violetsCottage.giftedToday).toBe(true);
	});

	it('refuses a second gift the same day', () => {
		const s = male();
		s.player.gold = 5000;
		giveGift(s, 'flower');
		const second = giveGift(s, 'chocolates');
		expect(second).toMatchObject({ ok: false, reason: 'gifted-today' });
	});

	it('refuses if the player is broke', () => {
		const s = male();
		s.player.gold = 10;
		expect(giveGift(s, 'jewelry')).toMatchObject({ ok: false, reason: 'not-enough-gold' });
	});
});

describe('violet — proposal', () => {
	it('refuses below affection target', () => {
		const s = male();
		s.player.charm = VIOLET_CHARM_TARGET;
		s.igm.violetsCottage.affection = VIOLET_AFFECTION_TARGET - 1;
		expect(proposeToViolet(s, 0)).toMatchObject({ ok: false, reason: 'not-enough-affection' });
	});

	it('refuses below charm target', () => {
		const s = male();
		s.player.charm = VIOLET_CHARM_TARGET - 1;
		s.igm.violetsCottage.affection = VIOLET_AFFECTION_TARGET;
		expect(proposeToViolet(s, 0)).toMatchObject({ ok: false, reason: 'not-enough-charm' });
	});

	it('marries when both gates pass', () => {
		const s = male();
		s.player.charm = VIOLET_CHARM_TARGET;
		s.igm.violetsCottage.affection = VIOLET_AFFECTION_TARGET;
		const r = proposeToViolet(s, 1234);
		expect(r.ok).toBe(true);
		expect(s.romance.married).toBe(true);
		expect(s.romance.spouse).toBe('violet');
		expect(s.romance.marriedAt).toBe(1234);
		expect(s.igm.violetsCottage.married).toBe(true);
	});
});

describe('violet — view', () => {
	it('reports unavailable for female PCs', () => {
		const s = female();
		const v = violetCottageView(s);
		expect(v.available).toBe(false);
		expect(v.reason).toBe('wrong-gender');
	});

	it('reports availability and counters for an eligible PC', () => {
		const s = male();
		s.player.charm = 5;
		s.igm.violetsCottage.affection = 3;
		const v = violetCottageView(s);
		expect(v.available).toBe(true);
		expect(v.affection).toBe(3);
		expect(v.charm).toBe(5);
		expect(v.visitedToday).toBe(false);
		expect(v.giftedToday).toBe(false);
	});
});
