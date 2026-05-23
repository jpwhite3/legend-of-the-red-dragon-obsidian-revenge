<script lang="ts">
	/**
	 * Forest Scene — three states:
	 *
	 *   stage='lush'     — ordinary woods (default)
	 *   stage='haunted'  — turns spent down to the bone (forest grows long shadows)
	 *   stage='cursed'   — high dragon-kill veteran; the woods themselves are wary
	 *
	 * Stage is a derived prop; route code passes whatever fits.
	 */
	import RasterScene from './RasterScene.svelte';

	export type ForestStage = 'lush' | 'haunted' | 'cursed';

	let { decorative = true, stage = 'lush' }: { decorative?: boolean; stage?: ForestStage } =
		$props();

	const alt = $derived(
		stage === 'cursed'
			? 'A path through black-trunked ancient oaks. Even the birds are silent.'
			: stage === 'haunted'
				? 'A path through ancient oaks. Long shadows; air a little colder.'
				: 'A path through ancient oaks'
	);
</script>

<div class="forest-scene forest-scene--{stage}">
	<RasterScene src="/scenes/forest.png" {alt} {decorative} />
	{#if stage !== 'lush'}
		<div class="forest-scene__overlay" aria-hidden="true"></div>
	{/if}
</div>

<style>
	.forest-scene {
		position: relative;
		width: 100%;
		height: 100%;
	}
	.forest-scene--haunted :global(img) {
		filter: brightness(0.85) saturate(0.85) hue-rotate(-10deg);
	}
	.forest-scene--cursed :global(img) {
		filter: brightness(0.65) saturate(0.55) hue-rotate(-25deg) contrast(1.1);
	}
	.forest-scene__overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		mix-blend-mode: multiply;
	}
	.forest-scene--haunted .forest-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 50%,
			color-mix(in srgb, var(--color-bg) 15%, transparent) 0%,
			color-mix(in srgb, var(--color-bg) 50%, transparent) 100%
		);
	}
	.forest-scene--cursed .forest-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 60%,
			color-mix(in srgb, var(--color-blood) 14%, transparent) 0%,
			color-mix(in srgb, var(--color-bg) 70%, transparent) 100%
		);
	}
</style>
