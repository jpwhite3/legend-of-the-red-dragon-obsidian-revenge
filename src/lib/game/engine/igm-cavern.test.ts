import { describe, expect, it } from 'vitest';
import { CAVERN_LEVEL_GATE, CAVERN_TURNS_PER_DAY } from '../constants';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import {
	canEnterCavern,
	cavernFightsRemaining,
	drinkWaterfall,
	mineDiamonds,
	searchCavern,
	subAreaUsedToday,
	visitOldMagician
} from './igm-cavern';
import { hasPlotPoint } from './quest';

const cavernReady = () => {
	const s = newWarrior({ name: 'Vael', gender: 'Female', race: 'Human', className: 'Mystical' });
	s.player.level = CAVERN_LEVEL_GATE;
	s.player.maxHp = 60;
	s.player.hp = 60;
	s.player.gold = 1000;
	return s;
};

describe('cavern gate', () => {
	it('refuses below the level gate', () => {
		const s = cavernReady();
		s.player.level = CAVERN_LEVEL_GATE - 1;
		const g = canEnterCavern(s);
		expect(g).toMatchObject({ ok: false, reason: 'too-low-level', levelsShort: 1 });
	});

	it('refuses dead players', () => {
		const s = cavernReady();
		s.player.alive = false;
		expect(canEnterCavern(s)).toMatchObject({ ok: false, reason: 'dead' });
	});

	it('refuses once daily fights are exhausted', () => {
		const s = cavernReady();
		s.igm.lordCavern.fightsToday = CAVERN_TURNS_PER_DAY;
		expect(canEnterCavern(s)).toMatchObject({ ok: false, reason: 'used-today' });
	});

	it('reports remaining fights', () => {
		const s = cavernReady();
		expect(cavernFightsRemaining(s)).toBe(CAVERN_TURNS_PER_DAY);
		s.igm.lordCavern.fightsToday = 2;
		expect(cavernFightsRemaining(s)).toBe(CAVERN_TURNS_PER_DAY - 2);
	});
});

describe('searchCavern', () => {
	it('starts a cavern-context combat and burns one fight', () => {
		const s = cavernReady();
		const r = searchCavern(createRng(1), s);
		expect(r.kind).toBe('encounter');
		if (r.kind !== 'encounter') return;
		expect(s.world.combat).not.toBeNull();
		expect(s.world.combat?.context).toBe('cavern');
		expect(s.igm.lordCavern.fightsToday).toBe(1);
		expect(s.igm.lordCavern.discovered).toBe(true);
	});

	it('returns a gated result when blocked', () => {
		const s = cavernReady();
		s.player.level = 1;
		const r = searchCavern(createRng(1), s);
		expect(r.kind).toBe('gated');
	});
});

describe('cavern sub-areas', () => {
	it('old magician: gambling round burns the day flag and adjusts gold', () => {
		const s = cavernReady();
		const before = s.player.gold;
		const r = visitOldMagician(createRng(7), s);
		expect(r.ok).toBe(true);
		expect(subAreaUsedToday(s, 'old-magician')).toBe(true);
		// Gold either +stake or -stake; never unchanged.
		const stake = s.player.level * 25;
		expect([before + stake, before - stake]).toContain(s.player.gold);
	});

	it('old magician: drops sage-in-hollow plot point as fall-back', () => {
		const s = cavernReady();
		s.quest.redDragonDefeated = true;
		s.quest.plotPoints.push('burned-letter', 'widows-lament');
		expect(hasPlotPoint(s, 'sage-in-hollow')).toBe(false);
		const r = visitOldMagician(createRng(7), s);
		expect(r.ok).toBe(true);
		expect(hasPlotPoint(s, 'sage-in-hollow')).toBe(true);
	});

	it('waterfall: heals 25% of maxHp and grants charm', () => {
		const s = cavernReady();
		s.player.hp = 10;
		const before = s.player.charm;
		const r = drinkWaterfall(createRng(1), s);
		expect(r.ok).toBe(true);
		expect(s.player.hp).toBeGreaterThan(10);
		expect(s.player.charm).toBe(before + 1);
	});

	it('mine: costs HP, grants 0-3 gems, marks the day', () => {
		const s = cavernReady();
		s.player.hp = 50;
		const r = mineDiamonds(createRng(3), s);
		expect(r.ok).toBe(true);
		expect(s.player.hp).toBeLessThan(50);
		expect(subAreaUsedToday(s, 'diamond-mine')).toBe(true);
		expect(s.player.gems).toBeGreaterThanOrEqual(0);
		expect(s.player.gems).toBeLessThanOrEqual(3);
	});

	it('sub-areas are once per day', () => {
		const s = cavernReady();
		drinkWaterfall(createRng(1), s);
		const second = drinkWaterfall(createRng(2), s);
		expect(second).toMatchObject({ ok: false, reason: 'used-today' });
	});
});
