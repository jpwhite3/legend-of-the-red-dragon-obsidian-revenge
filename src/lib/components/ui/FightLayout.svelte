<script lang="ts">
	import EventTicker from './EventTicker.svelte';
	import CombatLog, { type LogLine } from './CombatLog.svelte';
	import type { Snippet } from 'svelte';

	type Mode = 'idle' | 'fight' | 'resolution';

	type Props = {
		/** Current mode drives the layout: idle expands the art, fight pins the actions and lifts the log. */
		mode: Mode;
		/** Combat log lines (most-recent at tail). Empty array hides the log. */
		lines: LogLine[];
		/** The scene art panel. Always rendered; it just shrinks in fight mode. */
		scene: Snippet;
		/** The combatants strip (monster portrait + dual HP bars). Rendered in fight mode only. */
		combatants?: Snippet;
		/** The idle body (HP, search button, location actions). Rendered in idle/resolution modes. */
		idle?: Snippet;
		/** The action buttons row. Sticks to the bottom in fight mode. */
		actions?: Snippet;
		/** The resolution panel (victory/defeat). Rendered in resolution mode in place of `actions`. */
		resolution?: Snippet;
		/** Optional aria label for the log; defaults to "Combat log". */
		logLabel?: string;
		/** Override Playwright test ids. */
		logTestid?: string;
	};

	let {
		mode,
		lines,
		scene,
		combatants,
		idle,
		actions,
		resolution,
		logLabel = 'Combat log',
		logTestid = 'combat-log'
	}: Props = $props();

	const isFight = $derived(mode === 'fight');
	const isResolution = $derived(mode === 'resolution');
</script>

<div class="fight-layout" data-mode={mode}>
	<div class="fight-layout__scene" data-mode={mode}>
		{@render scene()}
		{#if isFight}
			<EventTicker {lines} />
		{/if}
	</div>

	{#if isFight && combatants}
		<div class="fight-layout__combatants">
			{@render combatants()}
		</div>
	{/if}

	{#if isFight && lines.length > 0}
		<CombatLog {lines} variant="prominent" testid={logTestid} label={logLabel} />
	{/if}

	{#if isResolution && resolution}
		<div class="fight-layout__resolution">
			{@render resolution()}
		</div>
		{#if lines.length > 0}
			<CombatLog {lines} variant="compact" testid={logTestid} label={logLabel} />
		{/if}
	{/if}

	{#if !isFight && !isResolution && idle}
		<div class="fight-layout__idle">
			{@render idle()}
		</div>
		{#if lines.length > 0}
			<CombatLog {lines} variant="compact" testid={logTestid} label={logLabel} />
		{/if}
	{/if}

	{#if isFight && actions}
		<div class="fight-layout__actions">
			{@render actions()}
		</div>
	{/if}
</div>

<style>
	.fight-layout {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.fight-layout__scene {
		position: relative;
		margin: 0;
		overflow: hidden;
		border-radius: 4px;
		transition:
			max-height 280ms ease,
			opacity 240ms ease;
	}

	/* Idle: let the art breathe. The child SceneFrame controls the aspect ratio. */
	.fight-layout__scene[data-mode='idle'],
	.fight-layout__scene[data-mode='resolution'] {
		max-height: none;
	}

	/* Fight: collapse to a thin ambient strip so the log gets the screen. */
	.fight-layout__scene[data-mode='fight'] {
		max-height: 9rem;
	}
	.fight-layout__scene[data-mode='fight'] :global(figure) {
		aspect-ratio: auto !important;
		height: 9rem;
	}
	.fight-layout__scene[data-mode='fight'] :global(.scene-frame__caption) {
		display: none;
	}

	@media (min-width: 768px) {
		.fight-layout__scene[data-mode='fight'] {
			max-height: 12rem;
		}
		.fight-layout__scene[data-mode='fight'] :global(figure) {
			height: 12rem;
		}
	}

	.fight-layout__combatants {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 4px;
		background: linear-gradient(
			135deg,
			color-mix(in srgb, var(--color-bg-raised) 100%, transparent) 0%,
			color-mix(in srgb, var(--color-bg-soft) 100%, transparent) 100%
		);
		box-shadow:
			inset 0 1px 0 color-mix(in srgb, var(--color-fg) 5%, transparent),
			0 2px 8px rgba(0, 0, 0, 0.4);
	}

	.fight-layout__actions {
		position: sticky;
		bottom: calc(var(--spacing-safe-bottom, 0px) + 3.75rem);
		z-index: 20;
		padding: 0.5rem;
		border: 1px solid var(--color-border);
		border-radius: 4px;
		background: color-mix(in srgb, var(--color-bg) 94%, transparent);
		backdrop-filter: blur(8px);
		box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.45);
	}

	.fight-layout__resolution,
	.fight-layout__idle {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.fight-layout__scene {
			transition: none;
		}
	}
</style>
