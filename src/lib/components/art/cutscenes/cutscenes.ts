export type CutsceneId =
	| 'pp-burned-letter'
	| 'pp-widows-lament'
	| 'pp-sage-in-hollow'
	| 'pp-ember-scale'
	| 'pp-heartforge'
	| 'pp-true-name'
	| 'pp-old-kings-blade';

export const CUTSCENES: Array<{ id: CutsceneId; title: string; caption: string }> = [
	{
		id: 'pp-burned-letter',
		title: 'The Burned Letter',
		caption: 'A charred scrap, half a name still legible, hidden in the dragon hoard.'
	},
	{
		id: 'pp-widows-lament',
		title: "A Widow's Lament",
		caption: 'Olivia weeps under an autumn oak. The sky remembers a wing.'
	},
	{
		id: 'pp-sage-in-hollow',
		title: 'The Sage in the Hollow',
		caption: 'A circle that should not exist. Antlers, moss, and a single shaft of moonlight.'
	},
	{
		id: 'pp-ember-scale',
		title: 'The Ember Scale',
		caption: 'A wyrm-rib pried open. The scale glows from beneath.'
	},
	{
		id: 'pp-heartforge',
		title: 'The Heartforge',
		caption: 'The smith examines the scale by candlelight, one eye reflecting fire.'
	},
	{
		id: 'pp-true-name',
		title: 'A True Name',
		caption: 'A hymnbook between the floorboards of the inn. The page hums.'
	},
	{
		id: 'pp-old-kings-blade',
		title: "The Old King's Blade",
		caption: 'Obsidian-black, ember-veined, given over the cooling anvil.'
	}
];
