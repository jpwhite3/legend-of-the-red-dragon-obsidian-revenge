<script lang="ts">
	type Props = {
		title?: string;
		caption?: string;
		ratio?: '21/9' | '16/9' | '4/3' | '3/2';
		children?: import('svelte').Snippet;
	};
	let { title, caption, ratio = '16/9', children }: Props = $props();
</script>

<figure
	class="scene-frame relative overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-raised)] shadow-inner"
	style:aspect-ratio={ratio.replace('/', ' / ')}
>
	<div class="scene-frame__art absolute inset-0">
		{@render children?.()}
	</div>
	{#if title || caption}
		<figcaption
			class="scene-frame__caption from-bg/95 absolute right-0 bottom-0 left-0 bg-gradient-to-t to-transparent p-3 text-xs leading-snug backdrop-blur-[1px]"
		>
			{#if title}
				<div class="font-display text-sm text-[var(--color-gold)]">{title}</div>
			{/if}
			{#if caption}
				<div class="text-[var(--color-fg-soft)] italic">{caption}</div>
			{/if}
		</figcaption>
	{/if}
</figure>

<style>
	.scene-frame {
		--scene-ink: var(--color-fg);
		--scene-paper: var(--color-bg-raised);
		--scene-shadow: color-mix(in srgb, var(--color-fg) 12%, transparent);
		--scene-highlight: color-mix(in srgb, var(--color-gold) 14%, transparent);
	}

	.scene-frame :global(svg),
	.scene-frame :global(img) {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center;
	}

	.scene-frame__caption {
		background-image: linear-gradient(
			to top,
			color-mix(in srgb, var(--color-bg) 92%, transparent) 0%,
			transparent 100%
		);
	}
</style>
