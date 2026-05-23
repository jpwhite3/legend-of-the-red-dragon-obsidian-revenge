<script lang="ts">
	import { portraitForNpc, portraitImageFor, type PortraitId } from './portraits';

	type Props = {
		who: string;
		id?: PortraitId;
		decorative?: boolean;
	};
	let { who, id, decorative = false }: Props = $props();
	const resolved = $derived<PortraitId>(id ?? portraitForNpc(who));
	const src = $derived(portraitImageFor(resolved));
</script>

{#if src}
	<img
		{src}
		alt={decorative ? '' : who}
		aria-hidden={decorative ? 'true' : undefined}
		loading="lazy"
		decoding="async"
		draggable="false"
		class="block aspect-square w-full rounded-md object-cover"
	/>
{:else}
	<svg
		viewBox="0 0 120 120"
		role={decorative ? 'presentation' : 'img'}
		aria-label={decorative ? undefined : who}
		aria-hidden={decorative}
		xmlns="http://www.w3.org/2000/svg"
		class="block aspect-square w-full rounded-md"
	>
		<rect width="120" height="120" fill="var(--scene-paper, #2a1f14)" rx="6" />
		<rect
			width="120"
			height="120"
			fill="color-mix(in srgb, var(--color-fg) 6%, transparent)"
			rx="6"
		/>
		<ellipse cx="60" cy="60" rx="36" ry="38" fill="#2a1a10" />
		<ellipse cx="60" cy="60" rx="22" ry="28" fill="#cfa98a" />
		<rect x="44" y="86" width="32" height="20" fill="#cfa98a" />
		<path d="M28 120 L 28 110 Q 60 96 92 110 L 92 120 Z" fill="#444444" />
		<path d="M40 50 Q 60 24 80 50 Q 70 36 60 36 Q 50 36 40 50 Z" fill="#3a2a20" />
		<circle cx="52" cy="60" r="1.6" fill="#2a1a0a" />
		<circle cx="68" cy="60" r="1.6" fill="#2a1a0a" />
		<rect x="50" y="78" width="20" height="2" fill="#3a2410" />
	</svg>
{/if}
