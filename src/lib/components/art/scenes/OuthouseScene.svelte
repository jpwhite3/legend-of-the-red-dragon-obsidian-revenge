<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene
	src="/scenes/forest-outhouse.png"
	alt="A weathered outhouse deep in the forest"
	{decorative}
/>
