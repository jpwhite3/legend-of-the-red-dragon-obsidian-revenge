<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene
	src="/scenes/cavern-entrance.png"
	alt="The mouth of a great mountain cavern"
	{decorative}
/>
