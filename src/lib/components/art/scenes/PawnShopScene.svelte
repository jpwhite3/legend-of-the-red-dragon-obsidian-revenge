<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene src="/scenes/pawn-shop.png" alt="The cluttered pawn shop" {decorative} />
