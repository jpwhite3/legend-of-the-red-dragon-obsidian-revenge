<script lang="ts">
	import { NewsBoardScene, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { onMount } from 'svelte';

	const MOTD: readonly string[] = [
		'The Obsidian Dragon was sighted circling the foothills last night. Travelers, be wary.',
		'A young squire claims the dragon spoke her name. The townsfolk are uneasy.',
		'Master Halder declares a free training day for any warrior who slew a beast yesterday.',
		'The bank announces a temporary cap on interest. Wealthy citizens grumble.',
		'Violet has been seen leaving her cottage at odd hours. Speculation runs wild.',
		'A tinker passing through the gates swears the willow by the river is humming.',
		"Seth Able's new ballad 'Ash and Embers' has the inn weeping into their cups.",
		'Three farmhands have vanished near the old chapel in the woods.',
		'The healer ran out of bargain potions. Restock expected by sundown.',
		"Rumor: the Mate's gaze is said to age stone. Ironworkers have stopped quarrying.",
		'A peddler at the market sells an "anti-dragon trinket" of dubious origin.',
		'A sage was seen entering the forest at first light. None saw her return.',
		'Pawn-shop denizens report a sudden flood of inherited heirlooms.',
		'The cavern entrance has shifted again. Map-makers are furious.',
		'A child swears the second dragon has eyes of obsidian. Adults will not look.'
	];

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const day = $derived(game.state?.daily.day ?? 1);
	const motd = $derived(MOTD[(day - 1) % MOTD.length]);
	const log = $derived(game.state?.log ?? []);

	const recentEntries = $derived.by(() => {
		const reversed = [...log].reverse();
		return reversed.slice(0, 60);
	});

	function formatTime(t: number): string {
		const d = new Date(t);
		return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
	}

	/** "Day 4 · 19:03" (or just the time for legacy entries without a day field). */
	function formatEntry(entry: { t: number; day?: number }): string {
		const time = formatTime(entry.t);
		return entry.day ? `Day ${entry.day} · ${time}` : time;
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Town Square
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">Daily News</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Posted on the gallows-board by the well, freshly inked at dawn.
		</p>
	</header>

	<SceneFrame
		title="The Town News-Board"
		caption="Layered notices nailed in place. The newest one is still drying."
	>
		<NewsBoardScene />
	</SceneFrame>

	{#if !game.state}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else}
		<article class="panel space-y-2">
			<header class="flex items-baseline justify-between">
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">Today's herald</h3>
				<span class="text-[var(--color-fg-muted)] text-xs">Day {day}</span>
			</header>
			<p class="text-[var(--color-fg-soft)]">{motd}</p>
		</article>

		<article class="panel space-y-2">
			<header class="flex items-baseline justify-between">
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">Your recent deeds</h3>
				<span class="text-[var(--color-fg-muted)] text-xs">
					{recentEntries.length} entries
				</span>
			</header>
			{#if recentEntries.length === 0}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					Your tale is still unwritten. Walk into the forest and earn yourself a line.
				</p>
			{:else}
				<ol class="divide-y divide-[var(--color-border-soft)]">
					{#each recentEntries as entry (entry.t)}
						<li class="flex gap-3 py-1.5 text-sm">
							<span class="text-[var(--color-fg-muted)] w-28 shrink-0 font-mono text-xs">
								{formatEntry(entry)}
							</span>
							<span
								class="grow"
								class:text-[var(--color-success)]={entry.kind === 'reward'}
								class:text-[var(--color-blood)]={entry.kind === 'danger'}
								class:text-[var(--color-fg-soft)]={entry.kind === 'system' ||
									entry.kind === 'flavor'}
							>
								{entry.text}
							</span>
						</li>
					{/each}
				</ol>
			{/if}
		</article>

		<a href="/town/" class="btn">Return to Town</a>
	{/if}
</section>
