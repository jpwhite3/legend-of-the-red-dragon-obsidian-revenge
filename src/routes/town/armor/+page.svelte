<script lang="ts">
	import GearShop from '$components/town/GearShop.svelte';
	import { ArmorShopScene, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { onMount } from 'svelte';

	type Toast = { kind: 'ok' | 'err' | 'info'; text: string };

	let toast = $state<Toast | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const player = $derived(game.state?.player ?? null);
	const view = $derived(game.armorShop());

	function handleBuy(name: string): void {
		const r = game.buyArmor(name);
		if (!r.ok) {
			showToast(
				'err',
				r.reason === 'not-enough-gold'
					? `That armor costs ${r.netCost} gold after trade-in. You can't afford it.`
					: r.reason === 'tier-too-high'
						? "You aren't sturdy enough to bear that armor yet."
						: r.reason === 'already-equipped'
							? "You're already wearing that."
							: 'No such piece.'
			);
			return;
		}
		showToast('ok', `The smith straps you in — ${r.netCost} gold (trade-in ${r.tradeIn}).`);
	}

	function showToast(kind: Toast['kind'], text: string): void {
		toast = { kind, text };
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Market Street
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">Ye Olde Armoury</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			A barrel-chested smith waits at the counter, his eyes keen, his hammer keener.
		</p>
	</header>

	<SceneFrame title="Ye Olde Armoury" caption="Helm, shield, and breastplate, all hammered fresh.">
		<ArmorShopScene />
	</SceneFrame>

	{#if !player || !view || !game.state}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else}
		<GearShop
			quote={view.quote}
			rows={view.rows}
			gold={player.gold}
			level={player.level}
			statLabel="defense"
			emptyMessage="The smith chuckles. 'Earn your scars first, friend.'"
			onbuy={handleBuy}
		/>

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
