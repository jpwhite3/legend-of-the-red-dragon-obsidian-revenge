import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import { FOREST_EVENT_IDS, rollForestEvent } from './events';
import { SKILL_POINT_CAP } from '../constants';

const fresh = (
	overrides: Parameters<typeof newWarrior>[0] = {
		name: 'Aerith',
		gender: 'Female',
		race: 'Human',
		className: 'Mystical'
	}
) => newWarrior(overrides);

describe('forest events catalog', () => {
	it('exports all expected ids', () => {
		expect(new Set(FOREST_EVENT_IDS)).toEqual(
			new Set([
				'treasure',
				'old-man',
				'old-hag',
				'fairies',
				'olivia',
				'maiden-in-distress',
				'man-in-distress',
				'class.deathknight.trial',
				'class.mystical.tome',
				'class.thieving.heist',
				'plot.widows-lament',
				'plot.sage-in-hollow',
				'plot.ember-scale'
			])
		);
	});

	it('only fires gendered events for the matching gender', () => {
		const ids = new Set<string>();
		for (let seed = 0; seed < 600; seed++) {
			const s = fresh({ name: 'F', gender: 'Female', race: 'Human', className: 'Mystical' });
			const out = rollForestEvent(createRng(seed), s);
			ids.add(out.id);
		}
		expect(ids.has('olivia')).toBe(false); // gated to Male
		expect(ids.has('maiden-in-distress')).toBe(false); // gated to Male
		expect(ids.has('man-in-distress')).toBe(true);
	});

	it('only fires the active-class advancement event', () => {
		const ids = new Set<string>();
		for (let seed = 0; seed < 600; seed++) {
			const s = fresh({ name: 'D', gender: 'Male', race: 'Human', className: 'Death Knight' });
			ids.add(rollForestEvent(createRng(seed), s).id);
		}
		expect(ids.has('class.deathknight.trial')).toBe(true);
		expect(ids.has('class.mystical.tome')).toBe(false);
		expect(ids.has('class.thieving.heist')).toBe(false);
	});
});

describe('treasure event', () => {
	it('always increases gold', () => {
		for (let seed = 0; seed < 50; seed++) {
			const s = fresh();
			const before = s.player.gold;
			let out;
			let attempts = 0;
			do {
				out = rollForestEvent(createRng(seed * 13 + attempts), s);
				attempts += 1;
			} while (out.id !== 'treasure' && attempts < 100);
			if (out.id === 'treasure') {
				expect(s.player.gold).toBeGreaterThan(before);
			}
		}
	});
});

describe('class advancement events', () => {
	it('Mystical tome bumps tomesRead and (usually) skill points', () => {
		const s = fresh();
		s.player.skillPoints.Mystical = 10;
		// Force a Mystical tome by gating everything else: there's no UI knob,
		// so we just spam the picker until it lands.
		let attempts = 0;
		while (attempts < 200) {
			const before = {
				tomes: s.quest.classChains.Mystical.tomesRead,
				stage: s.quest.classChains.Mystical.stage,
				sp: s.player.skillPoints.Mystical
			};
			const out = rollForestEvent(createRng(2000 + attempts), s);
			attempts += 1;
			if (out.id !== 'class.mystical.tome') continue;
			expect(s.quest.classChains.Mystical.tomesRead).toBe(before.tomes + 1);
			expect(s.player.skillPoints.Mystical).toBe(before.sp + 1);
			expect(s.quest.classChains.Mystical.stage).toBeGreaterThanOrEqual(before.stage);
			return;
		}
		throw new Error('Mystical tome event never fired in 200 attempts');
	});

	it('respects the 40-point skill cap', () => {
		const s = fresh({ name: 'T', gender: 'Other', race: 'Elf', className: 'Thieving' });
		s.player.skillPoints.Thieving = SKILL_POINT_CAP;
		// Loop until a Thieving heist fires; verify we don't exceed the cap.
		let attempts = 0;
		while (attempts < 500) {
			const out = rollForestEvent(createRng(7000 + attempts), s);
			attempts += 1;
			if (out.id === 'class.thieving.heist') {
				expect(s.player.skillPoints.Thieving).toBe(SKILL_POINT_CAP);
				return;
			}
		}
		throw new Error('Thieving heist never fired in 500 attempts');
	});
});

describe('curse / heal events keep state legal', () => {
	it('old-hag curse never reduces HP below 1', () => {
		for (let seed = 0; seed < 200; seed++) {
			const s = fresh();
			s.player.hp = 2;
			s.player.maxHp = 100;
			const out = rollForestEvent(createRng(50_000 + seed), s);
			if (out.id !== 'old-hag') continue;
			expect(s.player.hp).toBeGreaterThanOrEqual(1);
		}
	});

	it('fairies never overheal past maxHp', () => {
		for (let seed = 0; seed < 200; seed++) {
			const s = fresh();
			s.player.hp = s.player.maxHp;
			const out = rollForestEvent(createRng(80_000 + seed), s);
			if (out.id !== 'fairies') continue;
			expect(s.player.hp).toBeLessThanOrEqual(s.player.maxHp);
		}
	});
});
