<script lang="ts">
	/**
	 * Dragon Scene — adapts to victory state.
	 *
	 * The four states are derived from the two booleans the engine already
	 * exposes (`quest.redDragonDefeated` for the red lair, `quest.obsidianDefeated`
	 * for the obsidian cliff):
	 *
	 *   variant='red',      defeated=false → glowing-coals red lair (default)
	 *   variant='red',      defeated=true  → cooling, quiet lair (post-slay)
	 *   variant='obsidian', defeated=false → moonlit black-glass cliff
	 *   variant='obsidian', defeated=true  → silenced cliff, no breath at all
	 *
	 * We only ship two PNGs; the post-slay states reuse the same base image
	 * with a CSS overlay (the same pattern used by CavernWomenScene). This
	 * gives the player visual feedback without commissioning new art.
	 */
	import RasterScene from './RasterScene.svelte';
	let {
		decorative = true,
		variant = 'red',
		defeated = false
	}: { decorative?: boolean; variant?: 'red' | 'obsidian'; defeated?: boolean } = $props();
	const src = $derived(
		variant === 'obsidian' ? '/scenes/dragon-cliff-obsidian.png' : '/scenes/dragon-cave-red.png'
	);
	const alt = $derived(
		defeated && variant === 'obsidian'
			? 'The black sea-cliff stands silent. The Obsidian Dragon is gone.'
			: defeated
				? "The Red Dragon's hoard cools. No breath stirs the cave."
				: variant === 'obsidian'
					? 'The Obsidian Dragon on a moonlit sea-cliff'
					: 'The Red Dragon coiled atop its hoard'
	);
</script>

<div class="dragon-scene" class:dragon-scene--defeated={defeated} class:dragon-scene--obsidian={variant === 'obsidian'}>
	<RasterScene {src} {alt} {decorative} loading={variant === 'red' ? 'eager' : 'lazy'} />
	{#if defeated}
		<div class="dragon-scene__overlay" aria-hidden="true"></div>
	{/if}
</div>

<style>
	.dragon-scene {
		position: relative;
		width: 100%;
		height: 100%;
	}
	.dragon-scene--defeated :global(img) {
		filter: brightness(0.55) saturate(0.55) hue-rotate(-10deg);
	}
	.dragon-scene--defeated.dragon-scene--obsidian :global(img) {
		filter: brightness(0.65) saturate(0.6) hue-rotate(15deg);
	}
	.dragon-scene__overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(
			ellipse at 50% 60%,
			color-mix(in srgb, var(--color-bg) 35%, transparent) 0%,
			color-mix(in srgb, var(--color-bg) 60%, transparent) 60%,
			color-mix(in srgb, var(--color-bg) 80%, transparent) 100%
		);
		mix-blend-mode: multiply;
	}
</style>
