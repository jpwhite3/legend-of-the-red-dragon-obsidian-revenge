import { describe, expect, it } from 'vitest';
import { masterForLevel, titleForKills } from '$lib/content';
import { dkScaledXp, MAX_LEVEL, MASTER_REWARD, SKILL_POINT_CAP, XP_TABLE } from '../constants';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import {
	applyLevelUp,
	canChallengeMaster,
	currentTitle,
	handleMasterDefeat,
	handleMasterVictory,
	isReadyForLevelUp,
	masterScalingPool,
	scaledMasterEnemy,
	startMasterFight,
	xpRequiredFor
} from './progression';

const seed = (n = 1) => createRng(n);

const fresh = () =>
	newWarrior({
		name: 'Aerith',
		gender: 'Female',
		race: 'Human',
		className: 'Mystical'
	});

describe('xp curve', () => {
	it('xpRequiredFor at level 1 = XP_TABLE[0]', () => {
		const s = fresh();
		expect(xpRequiredFor(s)).toBe(XP_TABLE[0]);
	});

	it('xpRequiredFor scales by dragonKills via dkScaledXp', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.dragonKills = 3;
		expect(xpRequiredFor(s)).toBe(dkScaledXp(5, 3));
	});

	it('xpRequiredFor returns Infinity above the level cap', () => {
		const s = fresh();
		s.player.level = MAX_LEVEL + 1;
		expect(xpRequiredFor(s)).toBe(Number.POSITIVE_INFINITY);
	});

	it('isReadyForLevelUp flips at exactly the required threshold', () => {
		const s = fresh();
		s.player.xp = XP_TABLE[0]! - 1;
		expect(isReadyForLevelUp(s)).toBe(false);
		s.player.xp = XP_TABLE[0]!;
		expect(isReadyForLevelUp(s)).toBe(true);
	});

	it('isReadyForLevelUp is false past the cap', () => {
		const s = fresh();
		s.player.level = MAX_LEVEL + 1;
		s.player.xp = 1_000_000;
		expect(isReadyForLevelUp(s)).toBe(false);
	});
});

describe('titles', () => {
	it('renders the masculine title for male warriors', () => {
		const s = fresh();
		s.player.gender = 'Male';
		const got = currentTitle(s);
		expect(got.rendered).toBe(titleForKills(0).masculine);
	});

	it('renders the feminine title for female warriors', () => {
		const s = fresh();
		s.player.gender = 'Female';
		const got = currentTitle(s);
		expect(got.rendered).toBe(titleForKills(0).feminine);
	});

	it("'Other' falls back to the masculine variant for now", () => {
		const s = fresh();
		s.player.gender = 'Other';
		const got = currentTitle(s);
		expect(got.rendered).toBe(titleForKills(0).masculine);
	});
});

describe('canChallengeMaster', () => {
	it('refuses when dead', () => {
		const s = fresh();
		s.player.alive = false;
		const r = canChallengeMaster(s);
		expect(r).toMatchObject({ ok: false, reason: 'dead' });
	});

	it('refuses when already in combat', () => {
		const s = fresh();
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
		expect(canChallengeMaster(s)).toMatchObject({ ok: false, reason: 'in-combat' });
	});

	it('refuses past the level cap', () => {
		const s = fresh();
		s.player.level = MAX_LEVEL + 1;
		s.player.xp = 1_000_000;
		expect(canChallengeMaster(s)).toMatchObject({ ok: false, reason: 'cap-reached' });
	});

	it('refuses if the master fight was already used today', () => {
		const s = fresh();
		s.player.xp = XP_TABLE[0]!;
		s.daily.masterFightUsed = true;
		expect(canChallengeMaster(s)).toMatchObject({ ok: false, reason: 'used-today' });
	});

	it('refuses if XP is short, reporting the deficit', () => {
		const s = fresh();
		s.player.xp = 10;
		const r = canChallengeMaster(s);
		expect(r.ok).toBe(false);
		if (!r.ok && r.reason === 'not-enough-xp') {
			expect(r.xpRequired).toBe(XP_TABLE[0]);
			expect(r.xpShort).toBe(XP_TABLE[0]! - 10);
		}
	});

	it('opens the gate when XP, day-quota, and aliveness all line up', () => {
		const s = fresh();
		s.player.xp = XP_TABLE[0]!;
		const r = canChallengeMaster(s);
		expect(r.ok).toBe(true);
		if (r.ok) {
			expect(r.master).toEqual(masterForLevel(1));
		}
	});
});

describe('master scaling', () => {
	it('returns 0 for a fresh level-1 warrior with no banked HP', () => {
		const s = fresh();
		expect(masterScalingPool(s)).toBe(0);
	});

	it('credits banked maxHP picks at 1/5', () => {
		const s = fresh();
		s.player.level = 5;
		s.player.maxHp = 70; // base 50, +20 from banked HP picks (=4 picks)
		// pool = 4 * 0.33 = ~1.32 -> rounds to 1
		expect(masterScalingPool(s)).toBe(1);
	});

	it('scaledMasterEnemy with dk=0 returns the master untouched', () => {
		const s = fresh();
		const master = masterForLevel(1)!;
		const enemy = scaledMasterEnemy(seed(99), master, s);
		expect(enemy.hp).toBe(master.hp);
		expect(enemy.attack).toBe(master.attack);
		expect(enemy.defense).toBe(master.defense);
		expect(enemy.maxHp).toBe(master.hp);
		expect(enemy.gold).toBe(0);
		expect(enemy.xp).toBe(0);
	});
});

describe('startMasterFight', () => {
	it('opens combat, heals to full, and burns the daily quota', () => {
		const s = fresh();
		s.player.xp = XP_TABLE[0]!;
		s.player.hp = 1;
		const r = startMasterFight(seed(3), s);
		expect(r.ok).toBe(true);
		expect(s.player.hp).toBe(s.player.maxHp);
		expect(s.daily.masterFightUsed).toBe(true);
		expect(s.world.combat).not.toBeNull();
		expect(s.world.combat?.context).toBe('master');
		expect(s.world.combat?.surprised).toBe(false);
	});

	it('refuses when the gate is closed and leaves state untouched', () => {
		const s = fresh();
		s.player.xp = 0;
		const before = s.daily.masterFightUsed;
		const r = startMasterFight(seed(4), s);
		expect(r.ok).toBe(false);
		expect(s.daily.masterFightUsed).toBe(before);
		expect(s.world.combat).toBeNull();
	});
});

describe('applyLevelUp', () => {
	it('grants +1 lvl, +10 maxHP, +1 atk, +1 def, full heal, +1 SP in active class', () => {
		const s = fresh();
		s.player.className = 'Mystical';
		s.player.level = 3;
		s.player.maxHp = 30;
		s.player.hp = 5;
		s.player.attack = 4;
		s.player.defense = 4;
		s.player.skillPoints.Mystical = 7;
		const r = applyLevelUp(s);
		expect(r.newLevel).toBe(4);
		expect(s.player.level).toBe(4);
		expect(s.player.maxHp).toBe(30 + MASTER_REWARD.maxHpDelta);
		expect(s.player.hp).toBe(s.player.maxHp);
		expect(s.player.attack).toBe(5);
		expect(s.player.defense).toBe(5);
		expect(s.player.skillPoints.Mystical).toBe(8);
		expect(r.classSkillDelta).toBe(1);
		expect(r.classSkillCapped).toBe(false);
	});

	it('caps the active class at SKILL_POINT_CAP and reports it', () => {
		const s = fresh();
		s.player.className = 'Death Knight';
		s.player.skillPoints['Death Knight'] = SKILL_POINT_CAP;
		const r = applyLevelUp(s);
		expect(s.player.skillPoints['Death Knight']).toBe(SKILL_POINT_CAP);
		expect(r.classSkillDelta).toBe(0);
		expect(r.classSkillCapped).toBe(true);
	});
});

describe('master fight resolution', () => {
	it('handleMasterVictory levels up and marks resolved=victory', () => {
		const s = fresh();
		s.player.xp = XP_TABLE[0]!;
		const start = startMasterFight(seed(5), s);
		expect(start.ok).toBe(true);
		// Force the fight to "victory" by zeroing enemy HP and stamping it.
		// (handleMasterVictory doesn't itself check HP — it trusts the caller.)
		const r = handleMasterVictory(s);
		expect(r.levelUp.newLevel).toBe(2);
		expect(s.world.combat?.resolved).toBe('victory');
	});

	it('handleMasterDefeat clamps HP, keeps the player alive, marks defeat', () => {
		const s = fresh();
		s.player.xp = XP_TABLE[0]!;
		startMasterFight(seed(6), s);
		s.player.hp = 0;
		const r = handleMasterDefeat(s);
		expect(s.player.hp).toBe(1);
		expect(s.player.alive).toBe(true);
		expect(s.world.combat?.resolved).toBe('defeat');
		expect(r.masterName.length).toBeGreaterThan(0);
	});

	it('throws if called outside a master fight', () => {
		const s = fresh();
		expect(() => handleMasterVictory(s)).toThrow(/master fight/);
		expect(() => handleMasterDefeat(s)).toThrow(/master fight/);
	});
});
