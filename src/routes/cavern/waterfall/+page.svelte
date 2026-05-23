<script lang="ts">
	import { SceneFrame, WaterfallScene } from '$lib/components/art';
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
	const used = $derived(game.cavernSubAreaUsed('waterfall'));
	const tooLowLevel = $derived((gs?.player.level ?? 0) < CAVERN_LEVEL_GATE);
	const disabled = $derived(used || tooLowLevel);
	const buttonLabel = $derived(
		used
			? 'Already drunk today'
			: tooLowLevel
				? `Return at level ${CAVERN_LEVEL_GATE}`
				: 'Drink from the falls'
	);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
	}

	function go(): void {
		flashLines = [];
		const r = game.drinkWaterfall();
		if (!r.ok) {
			if (r.reason === 'used-today') {
				appendFlash([{ kind: 'system', text: 'You have already drunk your fill today.' }]);
			} else if (r.reason === 'too-low-level') {
				appendFlash([{ kind: 'system', text: 'The waterfall does not sing for you yet.' }]);
			} else {
				appendFlash([{ kind: 'system', text: 'You are too weak to climb to the falls.' }]);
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
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Underground Waterfall</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Cold spray, a sound like distant singing, water that tastes of starlight.
		</p>
	</header>

	<SceneFrame
		title="The Underground Waterfall"
		caption="A pillar of falling water lit by a single shaft of pale daylight."
	>
		<WaterfallScene />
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
				A drink restores a quarter of your wounds and tugs at your charm. Once a day.
			</p>
			{#if tooLowLevel}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					The waterfall's song is not for you yet — its current would carry a young warrior away.
				</p>
			{/if}
			<button
				class="btn btn-primary w-full"
				onclick={go}
				{disabled}
				data-testid="waterfall-btn"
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
