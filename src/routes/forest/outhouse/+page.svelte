<script lang="ts">
	import { OuthouseScene, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { onMount } from 'svelte';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const usedToday = $derived(gs ? gs.igm.forestOuthouse.usesToday > 0 : false);
	const tooLowLevel = $derived(gs ? gs.player.level < 3 : false);
	const levelsShort = $derived(gs ? Math.max(0, 3 - gs.player.level) : 0);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
	}

	function tryDoor(): void {
		flashLines = [];
		const r = game.useOuthouse();
		if (!r.ok) {
			if (r.reason === 'used-today') {
				appendFlash([{ kind: 'system', text: 'The door is bolted from the inside today.' }]);
			} else if (r.reason === 'too-low-level') {
				appendFlash([
					{
						kind: 'system',
						text: `The door refuses to budge. Come back when you have ${r.levelsShort ?? 1} more level${r.levelsShort === 1 ? '' : 's'} under your belt.`
					}
				]);
			} else {
				appendFlash([{ kind: 'system', text: 'You are in no shape to be here.' }]);
			}
			return;
		}
		appendFlash(r.outcome.events);
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			A clearing in the wood
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Forest Outhouse</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			A weathered shack between two leaning oaks. It has seen things. It is somehow still here.
		</p>
	</header>

	<SceneFrame
		title="The Forest Outhouse"
		caption="A horseshoe over the door. A door that wants opening."
	>
		<OuthouseScene />
	</SceneFrame>

	{#if !gs}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else}
		<div class="panel space-y-2" data-testid="outhouse-foyer">
			{#if tooLowLevel}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					The door refuses to budge — come back when you have {levelsShort} more level{levelsShort ===
					1
						? ''
						: 's'} under your belt.
				</p>
				<button class="btn w-full" disabled>Open the door</button>
			{:else if usedToday}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					You've already used the outhouse today. The door is bolted shut.
				</p>
				<button class="btn w-full" disabled>Open the door</button>
			{:else}
				<p class="text-[var(--color-fg-soft)] text-sm">
					You can hear something move on the other side of the door. Or maybe nothing. There's no
					way to tell.
				</p>
				<button class="btn btn-primary w-full" onclick={tryDoor} data-testid="outhouse-open-btn"
					>Open the door</button
				>
			{/if}
		</div>

		{#if flashLines.length > 0}
			<div
				class="panel-inset font-mono text-xs leading-relaxed"
				data-testid="outhouse-log"
				role="log"
				aria-live="polite"
			>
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

	<a href="/forest/" class="btn">Back to the forest</a>
</section>
