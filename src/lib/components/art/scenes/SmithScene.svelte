<script lang="ts">
	/**
	 * The Heartforge — three states:
	 *
	 *   stage='cold'   — heartforge known, no True Name yet (smith refuses to work)
	 *   stage='heated' — both plot points present, ready to forge (default working forge)
	 *   stage='quenched' — Old King's Blade has been forged (smithy is calm, ember-only)
	 *
	 * Same single PNG, three CSS-overlay variants — keeps the asset story
	 * consistent with CavernWomenScene.
	 */
	import RasterScene from './RasterScene.svelte';

	export type SmithStage = 'cold' | 'heated' | 'quenched';

	let { decorative = true, stage = 'heated' }: { decorative?: boolean; stage?: SmithStage } =
		$props();

	const alt = $derived(
		stage === 'quenched'
			? "The Heartforge after the work is done — only embers and a cooling anvil"
			: stage === 'cold'
				? 'The Heartforge with banked coals; the smith is waiting for a name'
				: 'The Heartforge under a roaring blaze, an iron blank on the anvil'
	);
</script>

<div class="smith-scene smith-scene--{stage}">
	<RasterScene src="/scenes/smith-heartforge.png" {alt} {decorative} />
	{#if stage !== 'heated'}
		<div class="smith-scene__overlay" aria-hidden="true"></div>
	{/if}
</div>

<style>
	.smith-scene {
		position: relative;
		width: 100%;
		height: 100%;
	}
	.smith-scene--cold :global(img) {
		filter: brightness(0.7) saturate(0.7);
	}
	.smith-scene--quenched :global(img) {
		filter: brightness(0.55) saturate(0.6) hue-rotate(-5deg);
	}
	.smith-scene__overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		mix-blend-mode: multiply;
	}
	.smith-scene--cold .smith-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 70%,
			color-mix(in srgb, var(--color-bg) 25%, transparent) 0%,
			color-mix(in srgb, var(--color-bg) 65%, transparent) 80%
		);
	}
	.smith-scene--quenched .smith-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 65%,
			color-mix(in srgb, var(--color-bg) 35%, transparent) 0%,
			color-mix(in srgb, var(--color-bg) 75%, transparent) 100%
		);
	}
</style>
