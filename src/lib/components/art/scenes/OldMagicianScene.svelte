<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene
	src="/scenes/cavern-old-magician.png"
	alt="The old magician peeking up from his stone table"
	{decorative}
/>
