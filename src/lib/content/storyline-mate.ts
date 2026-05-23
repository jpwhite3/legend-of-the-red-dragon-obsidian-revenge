/**
 * Phase 9 — "The Mate's Revenge" plot-point catalog.
 *
 * Each plot point is a discrete piece of lore the player must discover
 * before challenging the Obsidian Dragon. They form a partial DAG: most
 * have prerequisites, and only the final one ("old-kings-blade") gates
 * the obsidian fight by itself. The DAG is enforced by `engine/quest.ts`.
 *
 * Triggers describe WHERE the plot point CAN drop, not WHEN; the actual
 * drop logic lives next to the corresponding system (forest events, inn
 * services, the dragon-victory reducer, etc.).
 */

export type PlotPointId =
	| 'widows-lament'
	| 'burned-letter'
	| 'sage-in-hollow'
	| 'ember-scale'
	| 'heartforge'
	| 'true-name'
	| 'old-kings-blade';

export type PlotTrigger = 'forest' | 'inn' | 'town' | 'newday' | 'dragon-victory' | 'smith';

export type PlotPointDef = {
	id: PlotPointId;
	name: string;
	teaser: string;
	description: string;
	trigger: PlotTrigger;
	requires: readonly PlotPointId[];
};

export const PLOT_POINTS: readonly PlotPointDef[] = [
	{
		id: 'burned-letter',
		name: 'The Burned Letter',
		teaser: "A scrap of charred parchment with a single legible word: 'Obsidian'.",
		description:
			"In the dragon's hoard you find a half-burned letter from a sister-dragon, signed only with a glyph that means 'obsidian.' She is mourned. She is named.",
		trigger: 'dragon-victory',
		requires: []
	},
	{
		id: 'widows-lament',
		name: "The Widow's Lament",
		teaser: 'Olivia knows more than a schoolgirl should.',
		description:
			"Olivia, weeping in the forest, tells you of a great black-scaled dragon that hunts the Northern Reaches now that her mate is dead. 'She knows your name,' Olivia whispers. 'I'm sorry.'",
		trigger: 'forest',
		requires: ['burned-letter']
	},
	{
		id: 'sage-in-hollow',
		name: 'The Sage in the Hollow',
		teaser: 'A clearing that was not there yesterday.',
		description:
			'A hidden hollow opens behind a pair of leaning oaks. A sage no younger than the forest itself meets you there and speaks of the old name and the older song.',
		trigger: 'forest',
		requires: ['widows-lament']
	},
	{
		id: 'ember-scale',
		name: 'The Ember Scale',
		teaser: 'A scale that smolders without heat.',
		description:
			'You pry an obsidian-veined scale from the ribs of a great wyrm. The sage in the hollow promised it would burn for any forge that knew its old name.',
		trigger: 'forest',
		requires: ['sage-in-hollow']
	},
	{
		id: 'heartforge',
		name: 'The Heartforge',
		teaser: "Cedrik mentions a smith who 'works only by candle and memory.'",
		description:
			'Cedrik directs you to a smith who works in a forge older than the kingdom. He examines the ember scale, nods once, and asks for three nights and your sleep.',
		trigger: 'inn',
		requires: ['ember-scale']
	},
	{
		id: 'true-name',
		name: 'The True Name',
		teaser: 'A folio of dragon-songs found between the inn floorboards.',
		description:
			'Folded into an old hymnbook is a stanza in dragon-tongue. Speak it aloud and the obsidian one will pause — long enough, perhaps, for one more breath.',
		trigger: 'inn',
		requires: ['heartforge']
	},
	{
		id: 'old-kings-blade',
		name: "The Old King's Blade",
		teaser: 'A sword the smith pulls from beneath the floor of his forge.',
		description:
			"The smith hands you a blade that drinks the candlelight. 'It was the old king's,' he says. 'It will pierce her scales. It will not pierce her grief. Be careful with both.'",
		trigger: 'smith',
		requires: ['true-name']
	}
];

export const PLOT_POINTS_BY_ID: Readonly<Record<PlotPointId, PlotPointDef>> = (() => {
	const out = {} as Record<PlotPointId, PlotPointDef>;
	for (const p of PLOT_POINTS) out[p.id] = p;
	return out;
})();

/** Plot points required for the Obsidian Dragon fight. */
export const PLOT_POINTS_REQUIRED: readonly PlotPointId[] = PLOT_POINTS.map((p) => p.id);
