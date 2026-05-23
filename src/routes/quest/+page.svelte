<script lang="ts">
	import { CutsceneArt, QuestTomeScene, SceneFrame, type CutsceneId } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { onMount } from 'svelte';
	import { PLOT_POINTS, type PlotPointId } from '$lib/content';

	function cutsceneFor(id: PlotPointId): CutsceneId {
		return `pp-${id}` as CutsceneId;
	}

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const acquired = $derived<Set<PlotPointId>>(
		new Set((gs?.quest.plotPoints ?? []) as PlotPointId[])
	);
	const progress = $derived(game.plotProgress());
	const ready = $derived(game.obsidianReady());
	const obsidianDone = $derived(gs?.quest.obsidianDefeated ?? false);
	const redDragonDefeated = $derived(gs?.quest.redDragonDefeated ?? false);

	function statusFor(p: (typeof PLOT_POINTS)[number]): 'acquired' | 'available' | 'locked' {
		if (acquired.has(p.id)) return 'acquired';
		const prereqsMet = p.requires.every((r) => acquired.has(r));
		return prereqsMet ? 'available' : 'locked';
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		{#if redDragonDefeated}
			<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
				A second song
			</p>
			<h2 class="font-display text-2xl text-[var(--color-blood)]">The Mate's Revenge</h2>
			<p class="text-[var(--color-fg-soft)] text-sm italic">
				The Red Dragon had kin. They are not pleased.
			</p>
		{:else}
			<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
				The Chronicler
			</p>
			<h2 class="font-display text-2xl text-[var(--color-gold)]">Songs and Stories</h2>
			<p class="text-[var(--color-fg-soft)] text-sm italic">
				Heralds keep the tales of the realm. Yours is yet to be written.
			</p>
		{/if}
	</header>

	<SceneFrame
		title="The Quest Journal"
		caption="Seven inset frames wait for the pieces of the song."
	>
		<QuestTomeScene />
	</SceneFrame>

	{#if !gs}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else if !gs.quest.redDragonDefeated}
		<div class="panel space-y-2">
			<p class="text-[var(--color-fg-soft)] text-sm">
				The greater storyline waits. First, finish the Red Dragon.
			</p>
			<a class="btn" href="/dragon/">To the Red Dragon's cave</a>
		</div>
	{:else}
		<div class="panel space-y-2" data-testid="quest-progress">
			<div class="flex items-baseline justify-between">
				<h3 class="font-display text-lg">Plot points</h3>
				{#if progress}
					<span class="font-mono text-[var(--color-fg-soft)] text-sm"
						>{progress.acquired} / {progress.total}</span
					>
				{/if}
			</div>
			{#if obsidianDone}
				<p class="text-[var(--color-success)] text-sm">
					You have ended the mate's revenge. The cliff is silent again.
				</p>
			{:else if ready}
				<p class="text-[var(--color-blood)] text-sm">
					Every clue is in your hand. The Obsidian Dragon waits.
				</p>
				<a class="btn btn-primary" href="/dragon/obsidian/" data-testid="to-obsidian-btn"
					>Walk the cliff path</a
				>
			{:else}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					Some pieces are still missing. Search the forest, listen at the inn, finish what was
					begun.
				</p>
			{/if}
		</div>

		<ul class="space-y-2" data-testid="plot-list">
			{#each PLOT_POINTS as plot}
				{@const status = statusFor(plot)}
				<li
					class="panel flex gap-4"
					data-testid="plot-row"
					data-plot-id={plot.id}
					data-plot-status={status}
				>
					<div
						class="h-24 w-32 shrink-0 overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-bg-raised)]"
					>
						{#if status === 'acquired'}
							<CutsceneArt id={cutsceneFor(plot.id)} alt={plot.name} />
						{:else}
							<div
								class="flex h-full w-full items-center justify-center text-[var(--color-fg-muted)] text-xs italic"
							>
								?
							</div>
						{/if}
					</div>
					<div class="flex-1 space-y-1">
						<header class="flex items-baseline justify-between gap-3">
							<h4 class="font-display text-base">
								{#if status === 'acquired'}
									<span class="text-[var(--color-success)]">{plot.name}</span>
								{:else if status === 'available'}
									<span class="text-[var(--color-gold)]">{plot.name}</span>
								{:else}
									<span class="text-[var(--color-fg-muted)]">???</span>
								{/if}
							</h4>
							<span class="font-mono text-[var(--color-fg-muted)] text-xs">
								{#if status === 'acquired'}
									discovered
								{:else if status === 'available'}
									within reach
								{:else}
									locked
								{/if}
							</span>
						</header>
						<p class="text-[var(--color-fg-soft)] text-sm">
							{#if status === 'acquired'}
								{plot.description}
							{:else if status === 'available'}
								<span class="italic">{plot.teaser}</span>
							{:else}
								<span class="text-[var(--color-fg-muted)] italic">The path here is hidden.</span>
							{/if}
						</p>
					</div>
				</li>
			{/each}
		</ul>
	{/if}

	<a href="/town/" class="btn">Return to Town</a>
</section>
