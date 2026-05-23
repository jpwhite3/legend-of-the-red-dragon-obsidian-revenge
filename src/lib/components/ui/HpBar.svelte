<script lang="ts">
	import { settings } from '$game/stores/settings.svelte';

	type Props = {
		current: number;
		max: number;
		label?: string;
		variant?: 'player' | 'enemy';
		/** Show floating "-N" / "+N" numbers as HP changes. Defaults to true. */
		floaters?: boolean;
	};

	let { current, max, label, variant = 'player', floaters = true }: Props = $props();

	type Floater = { id: number; delta: number; born: number };

	let floaterId = 0;
	let active = $state<Floater[]>([]);
	// Sentinel: the first effect run sets this to the live `current` without
	// emitting a floater. After that, every change emits a delta.
	let prev = $state<number | null>(null);

	const pct = $derived(max > 0 ? Math.max(0, Math.min(100, (current / max) * 100)) : 0);
	const lowHp = $derived(pct > 0 && pct < 25);

	$effect(() => {
		const next = current;
		if (prev === null) {
			prev = next;
			return;
		}
		const delta = next - prev;
		prev = next;
		if (delta === 0) return;
		if (!floaters) return;
		if (settings.reduceMotion) return;
		const f: Floater = { id: ++floaterId, delta, born: performance.now() };
		active.push(f);
		if (active.length > 4) active.splice(0, active.length - 4);
		setTimeout(() => {
			active = active.filter((x) => x.id !== f.id);
		}, 1200);
	});
</script>

<div class="hp-bar" data-variant={variant} class:hp-bar--low={lowHp}>
	{#if label}
		<div class="hp-bar__label">
			<span>{label}</span>
			<span class="hp-bar__value">{current} / {max}</span>
		</div>
	{/if}
	<div
		class="hp-bar__track"
		role="meter"
		aria-valuemin="0"
		aria-valuemax={max}
		aria-valuenow={current}
		aria-label={label ?? 'health'}
	>
		<div class="hp-bar__fill" style="width: {pct}%"></div>
		{#each active as f (f.id)}
			<span
				class="hp-bar__floater"
				class:hp-bar__floater--heal={f.delta > 0}
				class:hp-bar__floater--hurt={f.delta < 0}
			>
				{f.delta > 0 ? `+${f.delta}` : `${f.delta}`}
			</span>
		{/each}
	</div>
</div>

<style>
	.hp-bar {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.hp-bar__label {
		display: flex;
		justify-content: space-between;
		font-size: 0.875rem;
		color: var(--color-fg-soft);
	}
	.hp-bar__value {
		font-family: var(--font-mono);
		color: var(--color-fg);
	}
	.hp-bar__track {
		position: relative;
		height: 0.625rem;
		border-radius: 999px;
		background: var(--color-bg-sunken);
		border: 1px solid var(--color-border-soft);
		overflow: visible;
	}
	.hp-bar__fill {
		position: absolute;
		inset: 0;
		height: 100%;
		border-radius: 999px;
		transition: width 240ms ease;
	}
	.hp-bar[data-variant='player'] .hp-bar__fill {
		background: linear-gradient(90deg, var(--color-success), var(--color-gold));
	}
	.hp-bar[data-variant='enemy'] .hp-bar__fill {
		background: linear-gradient(90deg, var(--color-blood), var(--color-accent));
	}

	.hp-bar--low .hp-bar__fill {
		animation: hp-pulse 900ms ease-in-out infinite;
	}

	.hp-bar__floater {
		position: absolute;
		left: 50%;
		top: -0.25rem;
		transform: translate(-50%, 0);
		font-family: var(--font-mono);
		font-size: 0.875rem;
		font-weight: 700;
		pointer-events: none;
		text-shadow:
			0 0 4px rgba(0, 0, 0, 0.7),
			0 1px 2px rgba(0, 0, 0, 0.9);
		animation: floater-rise 1100ms ease-out forwards;
	}
	.hp-bar__floater--hurt {
		color: var(--color-blood);
	}
	.hp-bar__floater--heal {
		color: var(--color-success);
	}

	@keyframes floater-rise {
		0% {
			opacity: 0;
			transform: translate(-50%, 0);
		}
		15% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -2rem);
		}
	}

	@keyframes hp-pulse {
		0%,
		100% {
			filter: brightness(1);
		}
		50% {
			filter: brightness(1.35) saturate(1.2);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hp-bar__floater,
		.hp-bar--low .hp-bar__fill {
			animation: none;
		}
		.hp-bar__floater {
			opacity: 0;
		}
		.hp-bar__fill {
			transition: none;
		}
	}
</style>
