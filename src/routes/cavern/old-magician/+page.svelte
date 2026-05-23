<script lang="ts">
	import { OldMagicianScene, SceneFrame } from '$lib/components/art';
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
	const used = $derived(game.cavernSubAreaUsed('old-magician'));
	const tooLowLevel = $derived((gs?.player.level ?? 0) < CAVERN_LEVEL_GATE);
	const disabled = $derived(used || tooLowLevel);
	const buttonLabel = $derived(
		used
			? 'Already wagered today'
			: tooLowLevel
				? `Return at level ${CAVERN_LEVEL_GATE}`
				: 'Wager with the magician'
	);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
	}

	function go(): void {
		flashLines = [];
		const r = game.visitOldMagician();
		if (!r.ok) {
			if (r.reason === 'used-today') {
				appendFlash([{ kind: 'system', text: "He's out of patience for you today." }]);
			} else if (r.reason === 'too-low-level') {
				appendFlash([{ kind: 'system', text: 'He looks at you and laughs. "Come back later."' }]);
			} else {
				appendFlash([{ kind: 'system', text: 'You are in no shape to gamble.' }]);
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
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Old Magician</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			He sits at a stone table with a coin and a kettle and an interest in your money.
		</p>
	</header>

	<SceneFrame
		title="The Old Magician's Chamber"
		caption="A stone slab table, a brass coin, and a slightly larcenous twinkle."
	>
		<OldMagicianScene />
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
				He'll let you double your stake on the toss of a coin. The stake is your level × 25 gold.
			</p>
			{#if tooLowLevel}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					He looks at you and laughs. "Come back when your shoulders are wider, child."
				</p>
			{/if}
			<button
				class="btn btn-primary w-full"
				onclick={go}
				{disabled}
				data-testid="old-magician-btn"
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
