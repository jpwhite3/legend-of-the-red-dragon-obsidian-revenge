<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene
	src="/scenes/hall-of-fame.png"
	alt="A long stone hall lined with hero statues"
	{decorative}
/>
