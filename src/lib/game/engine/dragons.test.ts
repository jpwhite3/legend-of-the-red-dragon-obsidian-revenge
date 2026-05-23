import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import {
	canChallengeDragon,
	dragonScalingPool,
	handleDragonDefeat,
	handleDragonVictory,
	scaledDragonEnemy,
	startDragonFight
} from './dragons';
import {
	MAX_LEVEL,
	RED_DRAGON_GEM_CAP,
	RED_DRAGON_GOLD_CAP,
	RED_DRAGON_GOLD_PER_KILL,
	RED_DRAGON_LEVEL_GATE,
	RED_DRAGON_STATS,
	STARTING_PLAYER
} from '../constants';

const fresh = () =>
	newWarrior({ name: 'Vael', gender: 'Female', race: 'Human', className: 'Mystical' });

const ready = () => {
	const s = fresh();
	s.player.level = RED_DRAGON_LEVEL_GATE; // 16
	s.player.maxHp = 10 + MAX_LEVEL * 10; // 160
	s.player.hp = s.player.maxHp;
	s.player.attack = 1 + MAX_LEVEL;
	s.player.defense = 1 + MAX_LEVEL;
	return s;
};

describe('canChallengeDragon', () => {
	it('refuses when below the level gate', () => {
		const s = fresh();
		const r = canChallengeDragon(s);
		expect(r).toMatchObject({ ok: false, reason: 'not-ready' });
		if (!r.ok && r.reason === 'not-ready') {
			expect(r.levelsShort).toBe(RED_DRAGON_LEVEL_GATE - 1);
		}
	});

	it('refuses when dead', () => {
		const s = ready();
		s.player.alive = false;
		expect(canChallengeDragon(s)).toMatchObject({ ok: false, reason: 'dead' });
	});

	it('refuses while in combat', () => {
		const s = ready();
		s.world.combat = {
			context: 'forest',
			enemy: {
				name: 'X',
				level: 1,
				weapon: 'Stick',
				hp: 1,
				maxHp: 1,
				attack: 1,
				defense: 1,
				gold: 0,
				xp: 0,
				winText: '',
				loseText: ''
			},
			playerTookDamage: false,
			surprised: false,
			resolved: null
		};
		expect(canChallengeDragon(s)).toMatchObject({ ok: false, reason: 'in-combat' });
	});

	it('refuses if the daily attempt was already used', () => {
		const s = ready();
		s.daily.dragonFightUsed = true;
		expect(canChallengeDragon(s)).toMatchObject({ ok: false, reason: 'used-today' });
	});

	it('opens the gate at the level cap with the daily quota intact', () => {
		const s = ready();
		expect(canChallengeDragon(s)).toEqual({ ok: true });
	});
});

describe('dragon scaling', () => {
	it('returns 0 for a fresh-cap warrior with no banked HP picks', () => {
		const s = ready();
		expect(dragonScalingPool(s)).toBe(0);
	});

	it('credits maxHP > 160 baseline at 1/5 scaled by 0.75', () => {
		const s = ready();
		s.player.maxHp = 210; // 50 over the 160 baseline = 10 picks
		// pool = round(10 * 0.75) = 8 (10*0.75=7.5 rounds to 8)
		expect(dragonScalingPool(s)).toBe(Math.round(10 * 0.75));
	});

	it('with pool=0 the dragon is the canonical 300/45/25 stat-block', () => {
		const s = ready();
		const enemy = scaledDragonEnemy(createRng(7), s);
		expect(enemy.hp).toBe(RED_DRAGON_STATS.hp);
		expect(enemy.attack).toBe(RED_DRAGON_STATS.attack);
		expect(enemy.defense).toBe(RED_DRAGON_STATS.defense);
		expect(enemy.name).toBe('The Red Dragon');
	});
});

describe('startDragonFight', () => {
	it('opens dragon-context combat and burns the daily flag', () => {
		const s = ready();
		const r = startDragonFight(createRng(1), s);
		expect(r.ok).toBe(true);
		expect(s.daily.dragonFightUsed).toBe(true);
		expect(s.world.combat?.context).toBe('dragon');
		expect(s.world.combat?.surprised).toBe(false);
	});

	it('refuses when the gate is closed', () => {
		const s = fresh();
		const r = startDragonFight(createRng(1), s);
		expect(r.ok).toBe(false);
		expect(s.world.combat).toBeNull();
	});
});

describe('handleDragonVictory', () => {
	it('grants charm, resets the warrior, preserves bank, marks the kill', () => {
		const s = ready();
		s.player.bank = 1234;
		s.player.charm = 5;
		s.player.gold = 999;
		startDragonFight(createRng(1), s);
		const r = handleDragonVictory(s);
		expect(r.dragonKills).toBe(1);
		expect(r.charmDelta).toBe(5);
		expect(s.player.dragonKills).toBe(1);
		expect(s.player.charm).toBe(10);
		expect(s.player.bank).toBe(1234); // preserved
		expect(s.player.level).toBe(STARTING_PLAYER.level);
		expect(s.player.maxHp).toBe(STARTING_PLAYER.maxHp);
		expect(s.player.attack).toBe(STARTING_PLAYER.attack);
		expect(s.player.defense).toBe(STARTING_PLAYER.defense);
		expect(s.player.weaponTier).toBe(0);
		expect(s.player.armorTier).toBe(0);
		expect(s.player.alive).toBe(true);
		expect(s.quest.redDragonDefeated).toBe(true);
		// gold restart = 50 + 50*1 = 100, no overflow
		expect(s.player.gold).toBeGreaterThanOrEqual(100);
	});

	it('flawless victory adds 150 gold and 1 gem', () => {
		const s = ready();
		startDragonFight(createRng(1), s);
		// Force flawless flag.
		s.world.combat!.playerTookDamage = false;
		const before = { gold: s.player.gold, gems: s.player.gems };
		const r = handleDragonVictory(s);
		expect(r.flawless).toBe(true);
		expect(s.player.gold).toBeGreaterThanOrEqual(before.gold + 150);
		expect(s.player.gems).toBeGreaterThanOrEqual(before.gems + 1);
	});

	it('caps gold at 300 and converts overflow into gems past DK 7', () => {
		const s = ready();
		s.player.dragonKills = 7; // next kill = 8
		startDragonFight(createRng(1), s);
		s.world.combat!.playerTookDamage = true; // not flawless
		const r = handleDragonVictory(s);
		expect(r.goldRestart).toBeLessThanOrEqual(RED_DRAGON_GOLD_CAP);
		expect(r.gemBonus).toBeLessThanOrEqual(RED_DRAGON_GEM_CAP);
		// At kills=8: overflow = 8 - 6 - 1 = 1 gem.
		expect(r.gemBonus).toBe(1);
		expect(r.goldRestart).toBe(RED_DRAGON_GOLD_CAP);
	});

	it('throws if called outside a dragon fight', () => {
		const s = fresh();
		expect(() => handleDragonVictory(s)).toThrow(/dragon fight/);
	});

	it('drops the burned letter on the first kill (and only the first)', () => {
		const s = ready();
		expect(s.quest.plotPoints).not.toContain('burned-letter');
		startDragonFight(createRng(1), s);
		handleDragonVictory(s);
		expect(s.quest.plotPoints).toContain('burned-letter');
		// A second kill mustn't double-add.
		s.player.level = RED_DRAGON_LEVEL_GATE;
		s.player.maxHp = 160;
		s.player.hp = s.player.maxHp;
		s.player.alive = true;
		s.daily.dragonFightUsed = false;
		s.world.combat = null;
		startDragonFight(createRng(2), s);
		handleDragonVictory(s);
		const burnedCount = s.quest.plotPoints.filter((p) => p === 'burned-letter').length;
		expect(burnedCount).toBe(1);
	});
});

describe('handleDragonDefeat', () => {
	it('zeros gold, marks dead, leaves bank alone', () => {
		const s = ready();
		s.player.gold = 250;
		s.player.bank = 999;
		startDragonFight(createRng(1), s);
		const r = handleDragonDefeat(s);
		expect(r.goldLost).toBe(250);
		expect(s.player.gold).toBe(0);
		expect(s.player.bank).toBe(999);
		expect(s.player.alive).toBe(false);
		expect(s.player.hp).toBe(0);
		expect(s.world.combat?.resolved).toBe('defeat');
	});
});

describe('cumulative dragon-kill rewards', () => {
	it('three sequential kills push the player past the gold cap', () => {
		const s = ready();
		s.player.bank = 0;

		for (let i = 0; i < 3; i++) {
			s.player.level = RED_DRAGON_LEVEL_GATE;
			s.player.maxHp = 160;
			s.player.hp = s.player.maxHp;
			s.player.alive = true;
			s.daily.dragonFightUsed = false;
			startDragonFight(createRng(10 + i), s);
			s.world.combat!.playerTookDamage = true;
			handleDragonVictory(s);
			s.world.combat = null;
		}
		expect(s.player.dragonKills).toBe(3);
		expect(s.player.gold).toBe(STARTING_PLAYER.gold + RED_DRAGON_GOLD_PER_KILL * 3);
	});
});
