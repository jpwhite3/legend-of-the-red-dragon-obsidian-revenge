<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene
	src="/scenes/cavern-diamond-mine.png"
	alt="A glittering gemstone seam inside the cavern"
	{decorative}
/>
