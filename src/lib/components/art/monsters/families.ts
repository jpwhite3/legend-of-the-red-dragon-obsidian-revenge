export type MonsterFamily =
	| 'humanoid'
	| 'beast'
	| 'undead'
	| 'dragonkin'
	| 'magical'
	| 'vermin'
	| 'aberration'
	| 'plant';

// Stems are matched with a leading word boundary so prefixes like "skelet" hit
// "skeleton", "skeletal", "skeletons" etc. without matching across word seams.
const STEMS: Array<{ family: MonsterFamily; stems: string[] }> = [
	{
		family: 'undead',
		stems: [
			'skelet',
			'zombi',
			'ghost',
			'wraith',
			'ghoul',
			'lich',
			'vampire',
			'specter',
			'spectre',
			'phantom',
			'banshee',
			'mumm',
			'undead',
			'corpse',
			'shade',
			'wight',
			'revenant'
		]
	},
	{
		family: 'dragonkin',
		stems: [
			'dragon',
			'wyvern',
			'wyrm',
			'drake',
			'serpent',
			'naga',
			'lindworm',
			'basilisk',
			'cockatrice',
			'hydra'
		]
	},
	{
		family: 'magical',
		stems: [
			'wizard',
			'sorcer',
			'mage',
			'witch',
			'warlock',
			'imp',
			'demon',
			'devil',
			'fiend',
			'fairy',
			'fey',
			'sprite',
			'pixie',
			'elemental',
			'golem',
			'spirit',
			'genie',
			'djinn',
			'angel',
			'lich'
		]
	},
	{
		family: 'plant',
		stems: [
			'tree',
			'treant',
			'vine',
			'shrub',
			'flower',
			'mushroom',
			'fung',
			'shambler',
			'thorn',
			'sprout'
		]
	},
	{
		family: 'aberration',
		stems: [
			'slime',
			'ooze',
			'jell',
			'pudding',
			'mimic',
			'beholder',
			'tentacle',
			'horror',
			'aberrat'
		]
	},
	{
		family: 'vermin',
		stems: [
			'rat',
			'spider',
			'beetle',
			'centipede',
			'scorpion',
			'wasp',
			'bee',
			'snake',
			'worm',
			'maggot',
			'slug',
			'ant',
			'roach',
			'leech',
			'tick',
			'flea',
			'fly',
			'mosquito',
			'gnat'
		]
	},
	{
		family: 'beast',
		stems: [
			'wolf',
			'bear',
			'lion',
			'tiger',
			'panther',
			'cougar',
			'boar',
			'horse',
			'stag',
			'hound',
			'dog',
			'cat',
			'beast',
			'ape',
			'gorilla',
			'monkey',
			'bull',
			'goat',
			'ram',
			'eagle',
			'hawk',
			'owl',
			'bat'
		]
	},
	{
		family: 'humanoid',
		stems: [
			'orc',
			'goblin',
			'kobold',
			'troll',
			'ogre',
			'giant',
			'gnoll',
			'hobgoblin',
			'bandit',
			'thief',
			'knight',
			'warrior',
			'pirate',
			'cultist',
			'bard',
			'ninja',
			'dwarf',
			'elf',
			'priest',
			'monk',
			'guard',
			'soldier',
			'minotaur',
			'centaur',
			'satyr',
			'human',
			'man',
			'woman'
		]
	}
];

const STEM_REGEX_CACHE = new Map<string, RegExp>();
function stemRegex(stem: string): RegExp {
	let r = STEM_REGEX_CACHE.get(stem);
	if (!r) {
		// \b stem  — match word starts only, but allow any suffix
		r = new RegExp(`\\b${stem}`);
		STEM_REGEX_CACHE.set(stem, r);
	}
	return r;
}

export function monsterFamilyFor(name: string): MonsterFamily {
	const haystack = name.toLowerCase();
	for (const { family, stems } of STEMS) {
		for (const s of stems) {
			if (stemRegex(s).test(haystack)) return family;
		}
	}
	return 'humanoid';
}
