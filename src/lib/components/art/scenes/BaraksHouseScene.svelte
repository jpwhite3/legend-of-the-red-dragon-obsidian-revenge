<script lang="ts">
	/**
	 * Barak's House — three states:
	 *
	 *   stage='visiting' — courting (default look)
	 *   stage='engaged'  — affection >= ~15 (warmer light, a second chair drawn up)
	 *   stage='wedded'   — married (cards put away, soft glow)
	 *
	 * Single PNG with CSS overlay variants — same pattern as the other scenes.
	 */
	import RasterScene from './RasterScene.svelte';

	export type BarakStage = 'visiting' | 'engaged' | 'wedded';

	let { decorative = true, stage = 'visiting' }: { decorative?: boolean; stage?: BarakStage } =
		$props();

	const alt = $derived(
		stage === 'wedded'
			? "Barak's parlor with the cards put away, two chairs by the hearth"
			: stage === 'engaged'
				? "Barak's parlor at evening, an extra cup at the felt table"
				: "Barak's parlor, the cards mid-deal"
	);
</script>

<div class="barak-scene barak-scene--{stage}">
	<RasterScene src="/scenes/baraks-house.png" {alt} {decorative} />
	{#if stage !== 'visiting'}
		<div class="barak-scene__overlay" aria-hidden="true"></div>
	{/if}
</div>

<style>
	.barak-scene {
		position: relative;
		width: 100%;
		height: 100%;
	}
	.barak-scene--engaged :global(img) {
		filter: brightness(1.05) saturate(1.05) hue-rotate(-5deg);
	}
	.barak-scene--wedded :global(img) {
		filter: brightness(1.1) saturate(1.1) hue-rotate(-10deg);
	}
	.barak-scene__overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		mix-blend-mode: soft-light;
	}
	.barak-scene--engaged .barak-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 60%,
			color-mix(in srgb, var(--color-gold) 18%, transparent) 0%,
			transparent 80%
		);
	}
	.barak-scene--wedded .barak-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 55%,
			color-mix(in srgb, var(--color-gold) 28%, transparent) 0%,
			color-mix(in srgb, var(--color-gold) 8%, transparent) 60%,
			transparent 100%
		);
	}
</style>
