<script lang="ts">
	import { SceneFrame, SmithScene } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { onMount } from 'svelte';
	import { hasPlotPoint } from '$game/engine/quest';
	import type { PlotPointId } from '$lib/content';

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	let lastResult = $state<
		| { kind: 'forged'; name: string }
		| { kind: 'already' }
		| { kind: 'no-name' }
		| { kind: 'no-forge' }
		| null
	>(null);

	const gs = $derived(game.state);
	const knowsForge = $derived(gs ? hasPlotPoint(gs, 'heartforge' as PlotPointId) : false);
	const hasName = $derived(gs ? hasPlotPoint(gs, 'true-name' as PlotPointId) : false);
	const blade = $derived(gs ? hasPlotPoint(gs, 'old-kings-blade' as PlotPointId) : false);
	// Forge stage controls the scene art and caption — the smith stokes the
	// fire when he can work, and lets it die back when there's nothing to do.
	const smithStage = $derived<'cold' | 'heated' | 'quenched'>(
		blade ? 'quenched' : hasName ? 'heated' : 'cold'
	);
	const sceneCaption = $derived(
		smithStage === 'quenched'
			? 'The work is done. The forge cools, slow as a long breath.'
			: smithStage === 'heated'
				? 'The bellows breathe. Sparks dance over the anvil.'
				: 'Coals banked low. The smith waits, patient as stone.'
	);

	function tryForge(): void {
		const r = game.visitSmith();
		if (r.ok) {
			lastResult = { kind: 'forged', name: r.plotDrop.name };
		} else if (r.reason === 'already-forged') {
			lastResult = { kind: 'already' };
		} else if (r.reason === 'true-name-required') {
			lastResult = { kind: 'no-name' };
		} else {
			lastResult = { kind: 'no-forge' };
		}
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Beneath the cliff
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Heartforge</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			A smithy older than the kingdom. The smith works only by candle and memory.
		</p>
	</header>

	<SceneFrame title="The Heartforge" caption={sceneCaption}>
		<SmithScene stage={smithStage} />
	</SceneFrame>

	{#if !gs}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else if !knowsForge}
		<div class="panel space-y-2" data-testid="smith-locked">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				You do not know this place. Cedrik at the inn will tell you, in time.
			</p>
		</div>
	{:else}
		<div class="panel space-y-2" data-testid="smith-foyer">
			{#if blade}
				<p class="text-[var(--color-success)] text-sm">
					You already carry the Old King's Blade. The smith only nods at you now.
				</p>
			{:else if hasName}
				<p class="text-[var(--color-fg-soft)] text-sm">
					The smith looks up. "Speak the name. Lay down the scale. I will pull the blade."
				</p>
				<button class="btn btn-primary w-full" onclick={tryForge} data-testid="forge-btn"
					>Forge the Old King's Blade</button
				>
			{:else}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					The smith waits. He will not work without the True Name. You don't have it yet.
				</p>
			{/if}
		</div>

		{#if lastResult}
			<div class="panel-inset text-sm" role="status" aria-live="polite">
				{#if lastResult.kind === 'forged'}
					<p class="text-[var(--color-success)]">
						You leave the Heartforge with <span class="font-bold">{lastResult.name}</span>.
					</p>
				{:else if lastResult.kind === 'already'}
					<p class="text-[var(--color-fg-muted)] italic">You already carry the blade.</p>
				{:else if lastResult.kind === 'no-name'}
					<p class="text-[var(--color-fg-muted)] italic">
						You don't yet have the True Name. Listen for it elsewhere.
					</p>
				{:else}
					<p class="text-[var(--color-fg-muted)] italic">
						You don't know the way to the forge yet.
					</p>
				{/if}
			</div>
		{/if}
	{/if}

	<a href="/town/" class="btn">Return to Town</a>
</section>
