<script lang="ts">
	/**
	 * The Slumbering Hare — three states:
	 *
	 *   stage='busy'    — common-room is full (default; hearth bright)
	 *   stage='settled' — late evening, fewer voices (after a long day)
	 *   stage='retired' — you've already rented your room (lights dim, upstairs is yours)
	 *
	 * Same single PNG, three CSS-overlay variants.
	 */
	import RasterScene from './RasterScene.svelte';

	export type InnStage = 'busy' | 'settled' | 'retired';

	let { decorative = true, stage = 'busy' }: { decorative?: boolean; stage?: InnStage } = $props();

	const alt = $derived(
		stage === 'retired'
			? 'The common-room is half-empty. Most lanterns are out.'
			: stage === 'settled'
				? 'The common-room at deep evening, a few patrons still nursing drinks'
				: 'The bustling inn at night'
	);
</script>

<div class="inn-scene inn-scene--{stage}">
	<RasterScene src="/scenes/inn.png" {alt} {decorative} />
	{#if stage !== 'busy'}
		<div class="inn-scene__overlay" aria-hidden="true"></div>
	{/if}
</div>

<style>
	.inn-scene {
		position: relative;
		width: 100%;
		height: 100%;
	}
	.inn-scene--settled :global(img) {
		filter: brightness(0.85) saturate(0.9);
	}
	.inn-scene--retired :global(img) {
		filter: brightness(0.65) saturate(0.7);
	}
	.inn-scene__overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		mix-blend-mode: multiply;
	}
	.inn-scene--settled .inn-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 60%,
			color-mix(in srgb, var(--color-bg) 10%, transparent) 0%,
			color-mix(in srgb, var(--color-bg) 45%, transparent) 100%
		);
	}
	.inn-scene--retired .inn-scene__overlay {
		background: radial-gradient(
			ellipse at 50% 60%,
			color-mix(in srgb, var(--color-bg) 25%, transparent) 0%,
			color-mix(in srgb, var(--color-bg) 65%, transparent) 100%
		);
	}
</style>
