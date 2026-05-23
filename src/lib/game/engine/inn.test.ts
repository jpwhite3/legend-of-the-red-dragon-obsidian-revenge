import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import {
	BARTENDER_DRINK_COST,
	BARTENDER_TIP_COST,
	buyDrink,
	buyTip,
	flirtWith,
	listenToSeth,
	proposeMarriage
} from './inn';
import { acquirePlotPoint, hasPlotPoint } from './quest';

const fresh = (g: 'Male' | 'Female' | 'Other' = 'Male') =>
	newWarrior({ name: 'A', gender: g, race: 'Human', className: 'Mystical' });

describe('bartender drink', () => {
	it('charges gold, +1 charm, marks the daily flag', () => {
		const s = fresh();
		s.player.gold = 100;
		const charm = s.player.charm;
		const r = buyDrink(s);
		expect(r.ok).toBe(true);
		expect(s.player.gold).toBe(100 - BARTENDER_DRINK_COST);
		expect(s.player.charm).toBe(charm + 1);
		expect(s.daily.bartenderDrinkUsed).toBe(true);
	});

	it('refuses a second drink in the same day', () => {
		const s = fresh();
		s.player.gold = 1000;
		buyDrink(s);
		const r = buyDrink(s);
		expect(r).toMatchObject({ ok: false, reason: 'already-served' });
	});

	it('refuses if low on gold', () => {
		const s = fresh();
		s.player.gold = 1;
		const r = buyDrink(s);
		expect(r).toMatchObject({ ok: false, reason: 'not-enough-gold' });
	});
});

describe('bartender tip', () => {
	it('returns flavor text and burns gold', () => {
		const s = fresh();
		s.player.gold = 500;
		const r = buyTip(createRng(7), s);
		expect(r.ok).toBe(true);
		if (r.ok) expect(r.tip.length).toBeGreaterThan(10);
		expect(s.player.gold).toBe(500 - BARTENDER_TIP_COST);
	});

	it('refuses repeats', () => {
		const s = fresh();
		s.player.gold = 1000;
		buyTip(createRng(1), s);
		const r = buyTip(createRng(2), s);
		expect(r).toMatchObject({ ok: false, reason: 'already-served' });
	});
});

describe("Seth Able's song", () => {
	it('grants exactly one buff per day and folds it into stats', () => {
		const s = fresh('Female');
		const baseAtk = s.player.attack;
		const baseDef = s.player.defense;
		const baseMaxHp = s.player.maxHp;
		const r = listenToSeth(createRng(11), s);
		expect(r.ok).toBe(true);
		expect(s.daily.sethSongUsed).toBe(true);
		expect(s.player.buffs).toHaveLength(1);
		const total =
			s.player.attack - baseAtk + (s.player.defense - baseDef) + (s.player.maxHp - baseMaxHp);
		expect(total).toBeGreaterThan(0);
	});

	it('refuses a second listen in the same day', () => {
		const s = fresh('Female');
		listenToSeth(createRng(1), s);
		const r = listenToSeth(createRng(2), s);
		expect(r).toMatchObject({ ok: false, reason: 'already-listened' });
	});

	it("replaces yesterday's buff if applied again after newday-clear", () => {
		const s = fresh('Female');
		listenToSeth(createRng(1), s);
		// Simulate newday clearing buffs and the daily flag.
		s.player.buffs = [];
		s.daily.sethSongUsed = false;
		const r2 = listenToSeth(createRng(2), s);
		expect(r2.ok).toBe(true);
		expect(s.player.buffs).toHaveLength(1);
	});
});

describe('flirts', () => {
	it('Violet refuses a Female PC', () => {
		const s = fresh('Female');
		const r = flirtWith(s, 'violet');
		expect(r).toMatchObject({ ok: false, reason: 'wrong-gender' });
	});

	it('Seth refuses a Male PC', () => {
		const s = fresh('Male');
		const r = flirtWith(s, 'seth');
		expect(r).toMatchObject({ ok: false, reason: 'wrong-gender' });
	});

	it('Violet flirt grants +1 charm and trips the daily flag', () => {
		const s = fresh('Male');
		const before = s.player.charm;
		const r = flirtWith(s, 'violet');
		expect(r.ok).toBe(true);
		expect(s.player.charm).toBe(before + 1);
		expect(s.daily.flirtedToday).toContain('violet');
	});

	it('refuses a second Violet flirt in the same day', () => {
		const s = fresh('Male');
		flirtWith(s, 'violet');
		const r = flirtWith(s, 'violet');
		expect(r).toMatchObject({ ok: false, reason: 'already-flirted-today' });
	});

	it('a married player cannot flirt with a different NPC', () => {
		const s = fresh('Male');
		s.romance.married = true;
		s.romance.spouse = 'violet';
		const r = flirtWith(s, 'barak');
		expect(r).toMatchObject({ ok: false, reason: 'already-married-elsewhere' });
	});
});

describe('proposeMarriage', () => {
	it('refuses without enough charm', () => {
		const s = fresh('Male');
		s.player.charm = 5;
		const r = proposeMarriage(s, 'violet', 1000);
		expect(r).toMatchObject({ ok: false, reason: 'not-enough-charm', needCharm: 20 });
	});

	it('marries the player when charm is sufficient', () => {
		const s = fresh('Male');
		s.player.charm = 20;
		const r = proposeMarriage(s, 'violet', 1000);
		expect(r.ok).toBe(true);
		expect(s.romance.married).toBe(true);
		expect(s.romance.spouse).toBe('violet');
		expect(s.romance.marriedAt).toBe(1000);
	});

	it('refuses a second marriage', () => {
		const s = fresh('Male');
		s.player.charm = 100;
		proposeMarriage(s, 'violet', 1);
		const r = proposeMarriage(s, 'barak', 2);
		expect(r).toMatchObject({ ok: false, reason: 'already-married' });
	});

	it('refuses Violet for a Female PC', () => {
		const s = fresh('Female');
		s.player.charm = 100;
		const r = proposeMarriage(s, 'violet', 1);
		expect(r).toMatchObject({ ok: false, reason: 'wrong-gender' });
	});
});

describe("Mate's-Revenge plot drops at the inn", () => {
	it("Cedrik's tip drops the heartforge plot point when the player carries an Ember Scale", () => {
		const s = fresh('Male');
		s.quest.redDragonDefeated = true;
		s.player.gold = 500;
		acquirePlotPoint(s, 'burned-letter');
		acquirePlotPoint(s, 'widows-lament');
		acquirePlotPoint(s, 'sage-in-hollow');
		acquirePlotPoint(s, 'ember-scale');
		const r = buyTip(createRng(1), s);
		expect(r.ok).toBe(true);
		if (r.ok) expect(r.plotDrop?.id).toBe('heartforge');
		expect(hasPlotPoint(s, 'heartforge')).toBe(true);
	});

	it("Seth's song drops the True Name when the player has the Heartforge", () => {
		const s = fresh('Female');
		s.quest.redDragonDefeated = true;
		acquirePlotPoint(s, 'burned-letter');
		acquirePlotPoint(s, 'widows-lament');
		acquirePlotPoint(s, 'sage-in-hollow');
		acquirePlotPoint(s, 'ember-scale');
		acquirePlotPoint(s, 'heartforge');
		const r = listenToSeth(createRng(1), s);
		expect(r.ok).toBe(true);
		if (r.ok) expect(r.plotDrop?.id).toBe('true-name');
		expect(hasPlotPoint(s, 'true-name')).toBe(true);
	});

	it('does not drop a plot point Cedrik already gave you', () => {
		const s = fresh('Male');
		s.quest.redDragonDefeated = true;
		s.player.gold = 500;
		acquirePlotPoint(s, 'burned-letter');
		acquirePlotPoint(s, 'widows-lament');
		acquirePlotPoint(s, 'sage-in-hollow');
		acquirePlotPoint(s, 'ember-scale');
		acquirePlotPoint(s, 'heartforge');
		const r = buyTip(createRng(1), s);
		expect(r.ok).toBe(true);
		if (r.ok) expect(r.plotDrop).toBeUndefined();
	});
});
