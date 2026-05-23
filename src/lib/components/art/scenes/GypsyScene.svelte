<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene src="/scenes/gypsy-tent.png" alt="Olivia's gypsy tent at midnight" {decorative} />
