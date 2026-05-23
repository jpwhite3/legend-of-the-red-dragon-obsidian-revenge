<script lang="ts">
	type Props = {
		src: string;
		alt?: string;
		decorative?: boolean;
		loading?: 'eager' | 'lazy';
	};
	let { src, alt = '', decorative = true, loading = 'lazy' }: Props = $props();
</script>

<img
	{src}
	alt={decorative ? '' : alt}
	aria-hidden={decorative ? 'true' : undefined}
	{loading}
	decoding="async"
	draggable="false"
/>
