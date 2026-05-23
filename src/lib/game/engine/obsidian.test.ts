import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { createRng } from '../rng';
import {
	canChallengeObsidian,
	handleObsidianDefeat,
	handleObsidianVictory,
	makeObsidianEnemy,
	startObsidianFight
} from './obsidian';
import { OBSIDIAN_DRAGON_CHARM_REWARD, OBSIDIAN_DRAGON_STATS } from '../constants';
import { PLOT_POINTS_REQUIRED } from '$lib/content';
import type { GameState } from '../schema';

function fresh(): GameState {
	return newWarrior({ name: 'Hero', gender: 'Female', race: 'Human', className: 'Death Knight' });
}

function ready(): GameState {
	const s = fresh();
	s.quest.redDragonDefeated = true;
	for (const id of PLOT_POINTS_REQUIRED) s.quest.plotPoints.push(id);
	return s;
}

describe('canChallengeObsidian', () => {
	it('refuses when the Red Dragon has not yet been defeated', () => {
		const s = fresh();
		const g = canChallengeObsidian(s);
		expect(g.ok).toBe(false);
		if (!g.ok) expect(g.reason).toBe('red-dragon-required');
	});

	it('refuses when plot points are incomplete', () => {
		const s = fresh();
		s.quest.redDragonDefeated = true;
		const g = canChallengeObsidian(s);
		expect(g.ok).toBe(false);
		if (!g.ok) expect(g.reason).toBe('plot-incomplete');
	});

	it('refuses when the daily attempt has been used', () => {
		const s = ready();
		s.daily.obsidianFightUsed = true;
		const g = canChallengeObsidian(s);
		expect(g.ok).toBe(false);
		if (!g.ok) expect(g.reason).toBe('used-today');
	});

	it('refuses when already defeated', () => {
		const s = ready();
		s.quest.obsidianDefeated = true;
		const g = canChallengeObsidian(s);
		expect(g.ok).toBe(false);
		if (!g.ok) expect(g.reason).toBe('already-won');
	});

	it('allows the fight when every gate is open', () => {
		const s = ready();
		expect(canChallengeObsidian(s).ok).toBe(true);
	});
});

describe('makeObsidianEnemy', () => {
	it('matches the canonical stat block (no DK scaling)', () => {
		const s = ready();
		const e = makeObsidianEnemy(createRng(1), s);
		expect(e.hp).toBe(OBSIDIAN_DRAGON_STATS.hp);
		expect(e.maxHp).toBe(OBSIDIAN_DRAGON_STATS.hp);
		expect(e.attack).toBe(OBSIDIAN_DRAGON_STATS.attack);
		expect(e.defense).toBe(OBSIDIAN_DRAGON_STATS.defense);
	});
});

describe('startObsidianFight', () => {
	it('mutates combat and burns the daily quota when ready', () => {
		const s = ready();
		const r = startObsidianFight(createRng(1), s);
		expect(r.ok).toBe(true);
		expect(s.world.combat?.context).toBe('obsidian');
		expect(s.daily.obsidianFightUsed).toBe(true);
	});

	it('returns the gate when blocked', () => {
		const s = fresh(); // no plot points, no red dragon
		const r = startObsidianFight(createRng(1), s);
		expect(r.ok).toBe(false);
		expect(s.world.combat).toBeNull();
		expect(s.daily.obsidianFightUsed).toBe(false);
	});
});

describe('handleObsidianVictory', () => {
	function withFight(s: GameState): void {
		startObsidianFight(createRng(1), s);
	}

	it('grants charm, sets quest flag, and picks an ending', () => {
		const s = ready();
		const charmBefore = s.player.charm;
		withFight(s);
		const r = handleObsidianVictory(s);
		expect(r.charmDelta).toBe(OBSIDIAN_DRAGON_CHARM_REWARD);
		expect(s.player.charm).toBe(charmBefore + OBSIDIAN_DRAGON_CHARM_REWARD);
		expect(s.quest.obsidianDefeated).toBe(true);
		expect(s.world.combat?.resolved).toBe('victory');
		expect(['married', 'high-charm', 'death-knight', 'mystical', 'thieving', 'stoic']).toContain(
			r.endingId
		);
	});

	it('detects flawless when no damage was taken', () => {
		const s = ready();
		withFight(s);
		// Default playerTookDamage is false; victory should be flawless.
		const r = handleObsidianVictory(s);
		expect(r.flawless).toBe(true);
	});

	it('reports non-flawless when the player has been hit', () => {
		const s = ready();
		withFight(s);
		s.world.combat!.playerTookDamage = true;
		const r = handleObsidianVictory(s);
		expect(r.flawless).toBe(false);
	});
});

describe('handleObsidianDefeat', () => {
	it('strips carried gold and marks the player dead', () => {
		const s = ready();
		s.player.gold = 500;
		startObsidianFight(createRng(1), s);
		const r = handleObsidianDefeat(s);
		expect(r.goldLost).toBe(500);
		expect(s.player.gold).toBe(0);
		expect(s.player.alive).toBe(false);
		expect(s.world.combat?.resolved).toBe('defeat');
	});
});
