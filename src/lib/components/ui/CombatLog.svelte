<script lang="ts">
	import { tick } from 'svelte';

	export type LogLine = { id: number; kind: string; text: string };

	type Props = {
		lines: LogLine[];
		/** Highlight the most recent line. Defaults to true. */
		highlightLatest?: boolean;
		/** Visual variant. `prominent` is for active combat, `compact` for idle / log-tail. */
		variant?: 'prominent' | 'compact';
		/** Override the test id used by Playwright. */
		testid?: string;
		/** Optional aria label override. */
		label?: string;
	};

	let {
		lines,
		highlightLatest = true,
		variant = 'prominent',
		testid = 'combat-log',
		label = 'Combat log'
	}: Props = $props();

	const kindClass: Record<string, string> = {
		damage: 'log-damage',
		danger: 'log-danger',
		reward: 'log-reward',
		flavor: 'log-flavor',
		system: 'log-system',
		info: 'log-info'
	};

	let scroller = $state<HTMLDivElement | null>(null);
	let latestId = $derived(lines.length > 0 ? lines[lines.length - 1]!.id : -1);

	$effect(() => {
		// Touch the latest id so this effect re-runs as the log grows.
		void latestId;
		if (!scroller) return;
		// Defer until after the new <p> has been inserted, then pin to bottom.
		void tick().then(() => {
			scroller?.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
		});
	});
</script>

<section
	class="combat-log"
	data-variant={variant}
	data-testid={testid}
	role="log"
	aria-live="polite"
	aria-label={label}
>
	<header class="combat-log__header">
		<span class="combat-log__title">Combat Log</span>
		<span class="combat-log__count" aria-hidden="true">{lines.length}</span>
	</header>
	<div class="combat-log__scroll" bind:this={scroller} role="region" aria-label={label}>
		{#if lines.length === 0}
			<p class="combat-log__empty">The wind in the trees.</p>
		{:else}
			{#each lines as line (line.id)}
				<p
					class="combat-log__line {kindClass[line.kind] ?? ''}"
					class:combat-log__line--latest={highlightLatest && line.id === latestId}
				>
					{line.text}
				</p>
			{/each}
		{/if}
	</div>
</section>

<style>
	.combat-log {
		background: var(--color-bg-sunken);
		border: 1px solid var(--color-border);
		border-radius: 4px;
		box-shadow:
			inset 0 2px 6px rgba(0, 0, 0, 0.5),
			0 0 0 1px color-mix(in srgb, var(--color-gold) 8%, transparent);
		display: flex;
		flex-direction: column;
		min-height: 0;
		overflow: hidden;
	}

	.combat-log[data-variant='prominent'] {
		min-height: clamp(14rem, 38vh, 22rem);
		flex: 1 1 auto;
	}

	.combat-log[data-variant='compact'] {
		min-height: 6rem;
		max-height: 14rem;
	}

	.combat-log__header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.375rem 0.75rem;
		border-bottom: 1px solid var(--color-border-soft);
		background: linear-gradient(
			180deg,
			color-mix(in srgb, var(--color-bg-raised) 70%, transparent) 0%,
			transparent 100%
		);
	}

	.combat-log__title {
		font-family: var(--font-display);
		font-size: 0.75rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--color-gold);
	}

	.combat-log__count {
		font-family: var(--font-mono);
		font-size: 0.625rem;
		color: var(--color-fg-muted);
	}

	.combat-log__scroll {
		flex: 1 1 auto;
		min-height: 0;
		overflow-y: auto;
		padding: 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		scroll-behavior: smooth;
	}

	.combat-log__scroll:focus-visible {
		outline: 2px solid var(--color-gold);
		outline-offset: -2px;
	}

	.combat-log__empty {
		color: var(--color-fg-muted);
		font-style: italic;
		font-size: 0.875rem;
	}

	.combat-log__line {
		font-family: var(--font-mono);
		font-size: 0.8125rem;
		line-height: 1.45;
		color: var(--color-fg-soft);
		margin: 0;
		padding: 0.0625rem 0;
		opacity: 0.85;
		transition:
			background-color 200ms ease,
			opacity 200ms ease;
	}

	.combat-log__line--latest {
		opacity: 1;
		background: color-mix(in srgb, var(--color-gold) 10%, transparent);
		padding: 0.125rem 0.375rem;
		margin: 0 -0.375rem;
		border-radius: 3px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.combat-log__line--latest {
			animation: log-pulse 320ms ease-out;
		}
	}

	@keyframes log-pulse {
		from {
			background: color-mix(in srgb, var(--color-gold) 32%, transparent);
		}
		to {
			background: color-mix(in srgb, var(--color-gold) 10%, transparent);
		}
	}

	.log-damage {
		color: var(--color-accent);
	}
	.log-danger {
		color: var(--color-blood);
		font-weight: 600;
	}
	.log-reward {
		color: var(--color-gold);
	}
	.log-flavor {
		color: var(--color-fg-soft);
		font-style: italic;
	}
	.log-system {
		color: var(--color-info);
	}
	.log-info {
		color: var(--color-fg-soft);
	}

	/* Honor the global reduce-motion preference too. */
	@media (prefers-reduced-motion: reduce) {
		.combat-log__scroll {
			scroll-behavior: auto;
		}
	}
</style>
