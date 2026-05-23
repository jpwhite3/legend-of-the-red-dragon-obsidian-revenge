<script lang="ts">
	import { GypsyScene, Portrait, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { gypsySeanceCost } from '$game/constants';
	import { onMount } from 'svelte';

	type Toast = { kind: 'ok' | 'err' | 'info'; text: string };

	let toast = $state<Toast | null>(null);
	let lastWhisper = $state<string | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const player = $derived(game.state?.player ?? null);
	const daily = $derived(game.state?.daily ?? null);
	const cost = $derived(player ? gypsySeanceCost(player.level) : 0);

	function paySeance(): void {
		const r = game.buySeance();
		if (!r.ok) {
			if (r.reason === 'used-today') {
				showToast('info', 'Olivia waves you off — the dead have spoken once today already.');
			} else {
				showToast('err', `She demands ${r.cost} gold. You don't have it.`);
			}
			return;
		}
		lastWhisper = r.whisper;
		showToast('ok', `You pay ${r.cost} gold and slip into trance.`);
	}

	function showToast(kind: Toast['kind'], text: string): void {
		toast = { kind, text };
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Tavern Street
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Gypsy Seer's Tent</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Smudged crystal ball, candle-smoke, and an old woman who already knows your answer.
		</p>
	</header>

	<SceneFrame
		title="The Gypsy Seer's Tent"
		caption="The crystal ball glows from within. Tarot fans across the silk."
	>
		<GypsyScene />
	</SceneFrame>

	<div class="panel flex items-center gap-4">
		<div class="h-24 w-24 shrink-0">
			<Portrait who="Olivia the Gypsy" />
		</div>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Olivia turns a card without looking at it. "Sit. Tell me which name you mean."
		</p>
	</div>

	{#if !player || !daily || !game.state}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else}
		<div class="panel space-y-2 text-sm">
			<p>
				"<em
					>The dead are dead, but they ain't cheap. For you, my{player.gender === 'Female'
						? ' pretty'
						: ' handsome'}, the price is a trifling <span class="font-mono">{cost}</span> gold.</em
				>"
			</p>
			<div class="text-[var(--color-fg-soft)] flex flex-wrap gap-x-4 gap-y-1">
				<span>Gold on hand: <span class="font-mono">{player.gold}</span></span>
				<span>Seances today: <span class="font-mono">{daily.gypsySeancesToday}</span></span>
			</div>
		</div>

		<div class="panel space-y-3">
			<h3 class="font-display tracking-wider text-[var(--color-gold)]">Seance</h3>
			{#if daily.gypsySeancesToday >= 1}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					Olivia waves you off — the dead have spoken once today already. Return at dawn.
				</p>
				<button class="btn w-full" disabled>Pay {cost} gold to speak with the dead</button>
			{:else}
				<button class="btn btn-primary w-full" onclick={paySeance} disabled={player.gold < cost}>
					Pay {cost} gold to speak with the dead
				</button>
			{/if}
			{#if lastWhisper}
				<blockquote class="panel-inset text-sm italic">
					{lastWhisper}
				</blockquote>
			{/if}
		</div>

		{#if toast}
			<p
				class="text-sm"
				class:text-[var(--color-success)]={toast.kind === 'ok'}
				class:text-[var(--color-blood)]={toast.kind === 'err'}
				class:text-[var(--color-fg-muted)]={toast.kind === 'info'}
				role="status"
			>
				{toast.text}
			</p>
		{/if}

		<a href="/town/" class="btn">Return to Town</a>
	{/if}
</section>
