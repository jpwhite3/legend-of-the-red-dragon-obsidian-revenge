<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = false }: { decorative?: boolean } = $props();
</script>

<RasterScene
	src="/scenes/title.png"
	alt="A small kingdom at golden-hour dusk, a dragon's wing far over the mountains"
	{decorative}
	loading="eager"
/>
