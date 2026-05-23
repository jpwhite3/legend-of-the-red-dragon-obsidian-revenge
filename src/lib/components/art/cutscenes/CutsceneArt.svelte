<script lang="ts">
	import type { CutsceneId } from './cutscenes';

	type Props = {
		id: CutsceneId;
		alt?: string;
		decorative?: boolean;
		loading?: 'eager' | 'lazy';
	};
	let { id, alt = '', decorative = false, loading = 'lazy' }: Props = $props();
</script>

<img
	src={`/cutscenes/${id}.png`}
	alt={decorative ? '' : alt}
	aria-hidden={decorative ? 'true' : undefined}
	{loading}
	decoding="async"
	draggable="false"
	class="block h-auto w-full rounded-md"
/>
