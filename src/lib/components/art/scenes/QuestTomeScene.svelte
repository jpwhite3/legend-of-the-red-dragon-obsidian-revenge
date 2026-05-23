<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene
	src="/scenes/quest-tome.png"
	alt="An open ancient quest journal on a dark oak desk"
	{decorative}
/>
