import { describe, expect, it } from 'vitest';
import { monsterFamilyFor } from './families';

describe('monsterFamilyFor', () => {
	it.each([
		['Skeletal Warrior', 'undead'],
		['Zombie Squire', 'undead'],
		['Wraith of Ash', 'undead'],
		['Ancient Red Dragon', 'dragonkin'],
		['Wyvern Scout', 'dragonkin'],
		['Hill Giant', 'humanoid'],
		['Goblin Bandit', 'humanoid'],
		['Dire Wolf', 'beast'],
		['Cave Bear', 'beast'],
		['Giant Rat', 'vermin'],
		['Cave Spider', 'vermin'],
		['Apprentice Wizard', 'magical'],
		['Imp', 'magical'],
		['Pixie Trickster', 'magical'],
		['Acid Slime', 'aberration'],
		['Treant Elder', 'plant'],
		['Mushroom Stalker', 'plant']
	])('%s -> %s', (name, expected) => {
		expect(monsterFamilyFor(name)).toBe(expected);
	});

	it('falls back to humanoid for unknown', () => {
		expect(monsterFamilyFor('Glorbnax of the Outer Spheres')).toBe('humanoid');
	});
});
