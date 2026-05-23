<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene
	src="/scenes/cavern-waterfall.png"
	alt="An underground waterfall in a cathedral chamber"
	{decorative}
/>
