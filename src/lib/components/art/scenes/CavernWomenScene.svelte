<script lang="ts">
	// Phase 14: shipped without bespoke raster art — reuses the cavern
	// entrance asset with mature-context framing and a warm-light tint.
	// A dedicated illustration is queued for the next art pass.
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<div class="cavern-women-scene">
	<RasterScene
		src="/scenes/cavern-entrance.png"
		alt="A soft red glow spills from a side passage off the cavern"
		{decorative}
	/>
	<div class="cavern-women-scene__overlay" aria-hidden="true"></div>
</div>

<style>
	.cavern-women-scene {
		position: relative;
		width: 100%;
		height: 100%;
	}
	.cavern-women-scene :global(img) {
		filter: hue-rotate(-15deg) saturate(0.85) brightness(0.72);
	}
	.cavern-women-scene__overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(
			ellipse at 50% 70%,
			color-mix(in srgb, var(--color-accent) 40%, transparent) 0%,
			color-mix(in srgb, var(--color-accent) 18%, transparent) 30%,
			rgba(0, 0, 0, 0.55) 100%
		);
		mix-blend-mode: multiply;
	}
</style>
