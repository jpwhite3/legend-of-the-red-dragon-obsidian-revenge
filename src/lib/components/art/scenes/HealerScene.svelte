<script lang="ts">
	/**
	 * Healer's Hut — three states:
	 *
	 *   stage='ready'     — full or near-full HP (default herbal warmth)
	 *   stage='wounded'   — hp/maxHp <= 1/3 (dim, herbs scattered)
	 *   stage='deceased'  — alive === false (cold; this hut is a way-station to the graveyard)
	 *
	 * One PNG, three CSS-overlay variants — same pattern as the dragon and
	 * smith scenes.
	 */
	import RasterScene from './RasterScene.svelte';

	export type HealerStage = 'ready' | 'wounded' | 'deceased';

	let { decorative = true, stage = 'ready' }: { decorative?: boolean; stage?: HealerStage } =
		$props();

	const alt = $derived(
		stage === 'deceased'
			? "The healer's hut hangs cold. A pale candle burns by the door."
			: stage === 'wounded'
				? "The healer's hut, dim with smoke. Bandages and bloodied cloth."
				: "The healer's smoky herbarium"
	);
</script>

<div class="healer-scene healer-scene--{stage}">
	<RasterScene src="/scenes/healer.png" {alt} {decorative} />
	{#if stage !== 'ready'}
		<div class="healer-scene__overlay" aria-hidden="true"></div>
	{/if}
</div>

<style>
	.healer-scene {
		position: relative;
		width: 100%;
		height: 100%;
	}
	.healer-scene--wounded :global(img) {
		filter: brightness(0.75) saturate(0.8);
	}
	.healer-scene--deceased :global(img) {
		filter: brightness(0.5) saturate(0.4) hue-rotate(-20deg);
	}
	.healer-scene__overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		mix-blend-mode: multiply;
	}
	.healer-scene--wounded .healer-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 50%,
			color-mix(in srgb, var(--color-blood) 18%, transparent) 0%,
			color-mix(in srgb, var(--color-bg) 60%, transparent) 80%
		);
	}
	.healer-scene--deceased .healer-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 50%,
			color-mix(in srgb, var(--color-bg) 40%, transparent) 0%,
			color-mix(in srgb, var(--color-bg) 80%, transparent) 100%
		);
	}
</style>
