<script lang="ts">
	import { DiamondMineScene, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { CAVERN_LEVEL_GATE } from '$game/constants';
	import { onMount } from 'svelte';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const used = $derived(game.cavernSubAreaUsed('diamond-mine'));
	const tooLowLevel = $derived((gs?.player.level ?? 0) < CAVERN_LEVEL_GATE);
	const disabled = $derived(used || tooLowLevel);
	const buttonLabel = $derived(
		used
			? 'Already mined today'
			: tooLowLevel
				? `Return at level ${CAVERN_LEVEL_GATE}`
				: 'Take a swing'
	);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
	}

	function go(): void {
		flashLines = [];
		const r = game.mineDiamonds();
		if (!r.ok) {
			if (r.reason === 'used-today') {
				appendFlash([{ kind: 'system', text: 'Your hands ache too much to swing a pick again.' }]);
			} else if (r.reason === 'too-low-level') {
				appendFlash([{ kind: 'system', text: 'The mine collapses if you take a step in.' }]);
			} else {
				appendFlash([{ kind: 'system', text: 'You cannot lift a pick in this state.' }]);
			}
			return;
		}
		appendFlash(r.events);
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			A side passage
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Diamond Mine</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			A working face, an abandoned pick, and faint glints in the wall just out of reach.
		</p>
	</header>

	<SceneFrame
		title="The Diamond Mine"
		caption="A horizontal seam of glittering stone and a forgotten pick."
	>
		<DiamondMineScene />
	</SceneFrame>

	{#if !gs}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else}
		<div class="panel space-y-2">
			<p class="text-[var(--color-fg-soft)] text-sm">
				Swing the pick. Lose some HP, gain some gems if luck holds. Once a day.
			</p>
			{#if tooLowLevel}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					The mine's roof is unstable. The seams below would bury a green warrior.
				</p>
			{/if}
			<button
				class="btn btn-primary w-full"
				onclick={go}
				{disabled}
				data-testid="diamond-mine-btn"
			>
				{buttonLabel}
			</button>
		</div>

		{#if flashLines.length > 0}
			<div class="panel-inset font-mono text-xs leading-relaxed" role="log" aria-live="polite">
				{#each flashLines as line (line.id)}
					<div
						class:text-[var(--color-success)]={line.kind === 'reward'}
						class:text-[var(--color-blood)]={line.kind === 'danger' || line.kind === 'damage'}
						class:text-[var(--color-fg-soft)]={line.kind === 'system' || line.kind === 'flavor'}
					>
						{line.text}
					</div>
				{/each}
			</div>
		{/if}
	{/if}

	<a href="/cavern/" class="btn">Back to the Cavern</a>
</section>
