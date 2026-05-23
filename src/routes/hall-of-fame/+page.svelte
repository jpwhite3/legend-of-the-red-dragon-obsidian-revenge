<script lang="ts">
	import { HallOfFameScene, SceneFrame } from '$lib/components/art';
	import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
	import { listHofEntries, clearHof } from '$game/save';
	import type { HofEntry } from '$game/schema';
	import { onMount } from 'svelte';

	let entries = $state<HofEntry[]>([]);
	let loading = $state(true);
	let confirmOpen = $state(false);

	async function refresh(): Promise<void> {
		loading = true;
		try {
			entries = await listHofEntries();
		} finally {
			loading = false;
		}
	}

	onMount(refresh);

	function handleClearRequest(): void {
		confirmOpen = true;
	}

	async function handleClearConfirm(): Promise<void> {
		confirmOpen = false;
		await clearHof();
		await refresh();
	}

	function formatDate(ts: number): string {
		try {
			return new Date(ts).toLocaleDateString();
		} catch {
			return '—';
		}
	}

	function causeLabel(c: HofEntry['cause']): string {
		switch (c) {
			case 'dragon-slain':
				return 'slew the Red Dragon';
			case 'obsidian-slain':
				return 'slew the Obsidian Dragon';
			case 'died':
				return 'fell in the cave';
		}
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Town Square
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">Hall of Fame</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Names carved in slate, polished by every generation that follows.
		</p>
	</header>

	<SceneFrame
		title="The Hall of Fame"
		caption="Stone heroes line the colonnade. Their nameplates wait for yours."
	>
		<HallOfFameScene />
	</SceneFrame>

	{#if loading}
		<p class="text-[var(--color-fg-muted)] text-sm italic">Reading the old slate…</p>
	{:else if entries.length === 0}
		<div class="panel">
			<p class="text-[var(--color-fg-soft)] text-sm">
				No names yet. The slate is blank — and waiting.
			</p>
		</div>
	{:else}
		<ol class="space-y-2" data-testid="hof-list">
			{#each entries as e, i (e.id)}
				<li class="panel space-y-1">
					<div class="flex items-baseline justify-between gap-3">
						<span class="font-display text-base text-[var(--color-gold)]">
							{i + 1}. {e.warriorName}
						</span>
						<span class="text-[var(--color-fg-muted)] text-xs">
							{formatDate(e.endedAt)}
						</span>
					</div>
					<div class="text-[var(--color-fg-soft)] text-sm">
						Level <span class="font-mono">{e.level}</span>
						{e.race}
						{e.className} ·
						<span class="font-mono">{e.dragonKills}</span> kill{e.dragonKills === 1 ? '' : 's'} ·
						{causeLabel(e.cause)}
						{#if e.obsidianDefeated}<span class="text-[var(--color-success)] ml-2"
								>★ Obsidian slain</span
							>{/if}
					</div>
				</li>
			{/each}
		</ol>

		<button class="btn btn-danger" onclick={handleClearRequest}>Wipe the slate</button>
	{/if}

	<a href="/town/" class="btn">Return to Town</a>

	<ConfirmDialog
		open={confirmOpen}
		title="Wipe the slate?"
		message="Every Hall of Fame entry across every save will be erased. This cannot be undone."
		confirmLabel="Wipe the slate"
		destructive
		onconfirm={handleClearConfirm}
		oncancel={() => (confirmOpen = false)}
	/>
</section>
