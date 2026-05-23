<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene src="/scenes/news-board.png" alt="The town news board at dawn" {decorative} />
