<script lang="ts">
	/**
	 * Town Square — phase of day.
	 *
	 * Phase is supplied by the route. We cycle the same single PNG through
	 * four moods using CSS color overlays + filters:
	 *
	 *   phase='dawn'  — pre-fight: a hush over Tradeway
	 *   phase='day'   — bright: most turns spent
	 *   phase='dusk'  — golden: the player has finished a few fights
	 *   phase='night' — most-defended: lanterns and shadow (default + cosmetic)
	 *
	 * Derivable from `daily.day` rotation, `daily.turns` remaining, or just
	 * defaulted to 'night' (the canonical Tradeway look).
	 */
	import RasterScene from './RasterScene.svelte';

	export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

	let { decorative = true, phase = 'night' }: { decorative?: boolean; phase?: DayPhase } =
		$props();

	const alt = $derived(
		phase === 'dawn'
			? 'Tradeway under a slate-grey dawn — shutters still drawn'
			: phase === 'day'
				? 'Tradeway in full daylight, market awnings up'
				: phase === 'dusk'
					? 'Tradeway at golden hour, lanterns being lit'
					: 'Tradeway by moonrise, lanterns burning'
	);
</script>

<div class="town-scene town-scene--{phase}">
	<RasterScene src="/scenes/town-square.png" {alt} {decorative} />
	{#if phase !== 'night'}
		<div class="town-scene__overlay" aria-hidden="true"></div>
	{/if}
</div>

<style>
	.town-scene {
		position: relative;
		width: 100%;
		height: 100%;
	}
	.town-scene--dawn :global(img) {
		filter: brightness(0.85) saturate(0.7) hue-rotate(15deg);
	}
	.town-scene--day :global(img) {
		filter: brightness(1.15) saturate(1.05) hue-rotate(-5deg);
	}
	.town-scene--dusk :global(img) {
		filter: brightness(1.05) saturate(1.1) hue-rotate(-15deg) contrast(1.05);
	}
	.town-scene__overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		mix-blend-mode: soft-light;
	}
	.town-scene--dawn .town-scene__overlay {
		background: linear-gradient(
			to bottom,
			color-mix(in srgb, #b3c4ce 35%, transparent) 0%,
			color-mix(in srgb, #d6c8a8 18%, transparent) 100%
		);
	}
	.town-scene--day .town-scene__overlay {
		background: linear-gradient(
			to bottom,
			color-mix(in srgb, #fff7d6 25%, transparent) 0%,
			color-mix(in srgb, #ffe7a8 12%, transparent) 100%
		);
	}
	.town-scene--dusk .town-scene__overlay {
		background: linear-gradient(
			to bottom,
			color-mix(in srgb, #ffb878 30%, transparent) 0%,
			color-mix(in srgb, #b85c2a 25%, transparent) 100%
		);
	}
</style>
