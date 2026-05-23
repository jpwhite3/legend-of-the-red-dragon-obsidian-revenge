<script lang="ts">
	import RasterScene from './RasterScene.svelte';
	let { decorative = true }: { decorative?: boolean } = $props();
</script>

<RasterScene src="/scenes/bank.png" alt="The bank's vault and counter" {decorative} />
