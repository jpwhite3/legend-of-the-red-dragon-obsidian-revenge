<script lang="ts">
	import { settings } from '$game/stores/settings.svelte';

	export type TickerLine = { id: number; kind: string; text: string };

	type Props = {
		/** The full log; the ticker watches the tail for new entries. */
		lines: TickerLine[];
		/** Override the dwell time, ms. */
		dwellMs?: number;
	};

	let { lines, dwellMs = 2400 }: Props = $props();

	let visible = $state<TickerLine | null>(null);
	let lastShownId = -1;
	let hideTimer: ReturnType<typeof setTimeout> | null = null;

	const kindClass: Record<string, string> = {
		damage: 'ticker--damage',
		danger: 'ticker--danger',
		reward: 'ticker--reward',
		flavor: 'ticker--flavor',
		system: 'ticker--system',
		info: 'ticker--info'
	};

	$effect(() => {
		// React to the very latest line.
		const latest = lines.length > 0 ? lines[lines.length - 1]! : null;
		if (!latest || latest.id === lastShownId) return;
		lastShownId = latest.id;
		visible = latest;
		if (hideTimer) clearTimeout(hideTimer);
		hideTimer = setTimeout(() => {
			visible = null;
			hideTimer = null;
		}, dwellMs);
		return () => {
			if (hideTimer) {
				clearTimeout(hideTimer);
				hideTimer = null;
			}
		};
	});

	const reduceMotion = $derived(settings.reduceMotion);
</script>

{#if visible}
	<div
		class="event-ticker {kindClass[visible.kind] ?? ''}"
		class:event-ticker--no-motion={reduceMotion}
		role="status"
		aria-live="polite"
		data-testid="event-ticker"
	>
		<span class="event-ticker__inner">{visible.text}</span>
	</div>
{/if}

<style>
	.event-ticker {
		position: absolute;
		left: 50%;
		bottom: 0.5rem;
		transform: translateX(-50%);
		max-width: min(92%, 36rem);
		padding: 0.5rem 0.875rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-bg-sunken) 88%, transparent);
		border: 1px solid color-mix(in srgb, var(--color-gold) 35%, var(--color-border));
		box-shadow:
			0 4px 18px rgba(0, 0, 0, 0.5),
			0 0 0 1px color-mix(in srgb, var(--color-gold) 14%, transparent);
		backdrop-filter: blur(6px);
		font-family: var(--font-mono);
		font-size: 0.8125rem;
		color: var(--color-fg);
		text-align: center;
		pointer-events: none;
		z-index: 5;
		animation: ticker-rise 240ms ease-out;
	}

	.event-ticker__inner {
		display: inline-block;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ticker--damage {
		color: var(--color-accent);
	}
	.ticker--danger {
		color: var(--color-blood);
		border-color: color-mix(in srgb, var(--color-blood) 60%, var(--color-border));
	}
	.ticker--reward {
		color: var(--color-gold);
	}
	.ticker--flavor {
		font-style: italic;
		color: var(--color-fg-soft);
	}
	.ticker--system {
		color: var(--color-info);
	}

	.event-ticker--no-motion {
		animation: none;
	}

	@keyframes ticker-rise {
		from {
			opacity: 0;
			transform: translate(-50%, 8px);
		}
		to {
			opacity: 1;
			transform: translate(-50%, 0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.event-ticker {
			animation: none;
		}
	}
</style>
