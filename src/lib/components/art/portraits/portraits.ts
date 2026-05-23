export type PortraitId =
	| 'olivia'
	| 'seth'
	| 'violet'
	| 'cedrik'
	| 'barak'
	| 'halder'
	| 'turgon'
	| 'mightye'
	| 'sigvar'
	| 'healer'
	| 'pawnbroker'
	| 'sage-in-hollow'
	| 'unknown';

const ALIASES: Record<string, PortraitId> = {
	olivia: 'olivia',
	'olivia the gypsy': 'olivia',
	'gypsy olivia': 'olivia',
	gypsy: 'olivia',
	seth: 'seth',
	'seth able': 'seth',
	bard: 'seth',
	violet: 'violet',
	'violet the barmaid': 'violet',
	barmaid: 'violet',
	cedrik: 'cedrik',
	'cedrik the bartender': 'cedrik',
	bartender: 'cedrik',
	barak: 'barak',
	"barak's house": 'barak',
	halder: 'halder',
	'master halder': 'halder',
	turgon: 'turgon',
	'master turgon': 'turgon',
	mightye: 'mightye',
	'mighty e': 'mightye',
	'weapon-smith': 'mightye',
	'weapons merchant': 'mightye',
	sigvar: 'sigvar',
	armorer: 'sigvar',
	'armor merchant': 'sigvar',
	healer: 'healer',
	'the healer': 'healer',
	pawnbroker: 'pawnbroker',
	'the pawnbroker': 'pawnbroker',
	'sage in the hollow': 'sage-in-hollow',
	'the sage': 'sage-in-hollow',
	sage: 'sage-in-hollow'
};

export function portraitForNpc(name: string): PortraitId {
	const key = name.trim().toLowerCase();
	return ALIASES[key] ?? 'unknown';
}

export function portraitImageFor(id: PortraitId): string | null {
	if (id === 'unknown') return null;
	return `/portraits/portrait-${id}.png`;
}
