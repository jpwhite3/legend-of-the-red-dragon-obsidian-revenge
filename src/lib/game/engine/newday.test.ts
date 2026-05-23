import { describe, expect, it } from 'vitest';
import { BANK_INTEREST_CAP, TURNS_PER_DAY } from '../constants';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import { advanceDay } from './newday';

const seed = (n = 1) => createRng(n);

describe('advanceDay', () => {
	it('increments the day counter and refills turns', () => {
		const s = newWarrior({
			name: 'A',
			gender: 'Male',
			race: 'Human',
			className: 'Death Knight'
		});
		s.daily.day = 7;
		s.daily.turns = 0;
		s.daily.forestFights = 4;
		s.daily.healerVisits = 2;
		s.daily.bankInterestApplied = true;
		const result = advanceDay(seed(), s, '2026-05-01T00:00:00.000Z');
		expect(result.day).toBe(8);
		expect(s.daily.day).toBe(8);
		expect(s.daily.turns).toBe(TURNS_PER_DAY);
		expect(s.daily.forestFights).toBe(0);
		expect(s.daily.healerVisits).toBe(0);
		expect(s.daily.bankInterestApplied).toBe(false);
		expect(s.daily.openedAt).toBe('2026-05-01T00:00:00.000Z');
	});

	it('revives a dead player and refills HP to maxHp', () => {
		const s = newWarrior({
			name: 'A',
			gender: 'Male',
			race: 'Human',
			className: 'Mystical'
		});
		s.player.maxHp = 30;
		s.player.hp = 0;
		s.player.alive = false;
		const result = advanceDay(seed(2), s);
		expect(result.revived).toBe(true);
		expect(s.player.alive).toBe(true);
		expect(s.player.hp).toBe(30);
	});

	it('clears the active combat record', () => {
		const s = newWarrior({
			name: 'A',
			gender: 'Male',
			race: 'Human',
			className: 'Mystical'
		});
		s.world.combat = {
			context: 'forest',
			enemy: {
				name: 'X',
				level: 1,
				weapon: 'Stick',
				hp: 5,
				maxHp: 5,
				attack: 1,
				defense: 1,
				gold: 0,
				xp: 0,
				winText: '',
				loseText: ''
			},
			playerTookDamage: true,
			surprised: false,
			resolved: 'defeat'
		};
		advanceDay(seed(3), s);
		expect(s.world.combat).toBeNull();
	});

	it('resets per-day skill use counters and IGM visit caps', () => {
		const s = newWarrior({
			name: 'A',
			gender: 'Other',
			race: 'Elf',
			className: 'Thieving'
		});
		s.player.skillUsesToday['Death Knight'] = 3;
		s.player.skillUsesToday.Mystical = 2;
		s.player.skillUsesToday.Thieving = 1;
		s.igm.violetsCottage.visitsToday = 4;
		s.igm.baraksHouse.visitsToday = 4;
		s.igm.lordCavern.fightsToday = 9;
		s.igm.pawnShop.soldToday = 5;
		s.igm.forestOuthouse.usesToday = 2;
		advanceDay(seed(4), s);
		expect(s.player.skillUsesToday['Death Knight']).toBe(0);
		expect(s.player.skillUsesToday.Mystical).toBe(0);
		expect(s.player.skillUsesToday.Thieving).toBe(0);
		expect(s.igm.violetsCottage.visitsToday).toBe(0);
		expect(s.igm.baraksHouse.visitsToday).toBe(0);
		expect(s.igm.lordCavern.fightsToday).toBe(0);
		expect(s.igm.pawnShop.soldToday).toBe(0);
		expect(s.igm.forestOuthouse.usesToday).toBe(0);
	});

	it('grants bank interest when the player used most of their turns', () => {
		const s = newWarrior({
			name: 'A',
			gender: 'Male',
			race: 'Human',
			className: 'Death Knight'
		});
		s.player.bank = 1000;
		s.daily.turns = 0;
		const result = advanceDay(seed(7), s);
		expect(result.interest.suppressedReason).toBeNull();
		expect(result.interest.ratePct).toBeGreaterThanOrEqual(1);
		expect(result.interest.ratePct).toBeLessThanOrEqual(10);
		expect(result.interest.gained).toBe(Math.trunc((1000 * result.interest.ratePct) / 100));
		expect(s.player.bank).toBe(1000 + result.interest.gained);
	});

	it('suppresses interest when the player still has turns left', () => {
		const s = newWarrior({
			name: 'A',
			gender: 'Male',
			race: 'Human',
			className: 'Death Knight'
		});
		s.player.bank = 1000;
		s.daily.turns = 8;
		const result = advanceDay(seed(8), s);
		expect(result.interest.suppressedReason).toBe('lazy');
		expect(result.interest.gained).toBe(0);
		expect(s.player.bank).toBe(1000);
	});

	it('suppresses interest when balance hits the solvency cap', () => {
		const s = newWarrior({
			name: 'A',
			gender: 'Male',
			race: 'Human',
			className: 'Death Knight'
		});
		s.player.bank = BANK_INTEREST_CAP;
		s.daily.turns = 0;
		const result = advanceDay(seed(9), s);
		expect(result.interest.suppressedReason).toBe('capped');
		expect(s.player.bank).toBe(BANK_INTEREST_CAP);
	});
});
