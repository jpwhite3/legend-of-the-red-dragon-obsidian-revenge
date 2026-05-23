<script lang="ts">
	/**
	 * Violet's Cottage — four affection stages.
	 *
	 * The four PNG variants in `static/scenes/violets-cottage*` were originally
	 * shipped without wiring. We map them to the four canonical stages that
	 * `igm-violet.ts` already exposes through `CottageView`:
	 *
	 *   stage 'curious'   — affection <  5     →  violets-cottage.png
	 *   stage 'courting'  — affection >= 5     →  violets-cottage-b.png
	 *   stage 'engaged'   — affection >= 15    →  violets-cottage-c.png
	 *   stage 'wedded'    — married === true   →  violets-cottage-d.png
	 *
	 * Pages that already know `view.affection` and `view.married` pass them
	 * through; the title-cards / hub fall back to 'curious'.
	 */
	import RasterScene from './RasterScene.svelte';

	export type CottageStage = 'curious' | 'courting' | 'engaged' | 'wedded';

	let {
		decorative = true,
		stage = 'curious'
	}: { decorative?: boolean; stage?: CottageStage } = $props();

	const src = $derived(
		stage === 'wedded'
			? '/scenes/violets-cottage-d.png'
			: stage === 'engaged'
				? '/scenes/violets-cottage-c.png'
				: stage === 'courting'
					? '/scenes/violets-cottage-b.png'
					: '/scenes/violets-cottage.png'
	);

	const alt = $derived(
		stage === 'wedded'
			? "Violet's cottage at dusk, lanterns lit and the door wreathed for a wedding"
			: stage === 'engaged'
				? "Violet's cottage with a candle in every window"
				: stage === 'courting'
					? "Violet's cottage on a clear evening, smoke from the chimney"
					: "Violet's cottage in the woods"
	);
</script>

<RasterScene {src} {alt} {decorative} />
