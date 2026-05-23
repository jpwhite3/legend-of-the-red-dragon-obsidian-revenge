<script lang="ts">
	import GearShop from '$components/town/GearShop.svelte';
	import { SceneFrame, WeaponShopScene } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { onMount } from 'svelte';

	type Toast = { kind: 'ok' | 'err' | 'info'; text: string };

	let toast = $state<Toast | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const player = $derived(game.state?.player ?? null);
	const view = $derived(game.weaponShop());

	function handleBuy(name: string): void {
		const r = game.buyWeapon(name);
		if (!r.ok) {
			showToast(
				'err',
				r.reason === 'not-enough-gold'
					? `That weapon costs ${r.netCost} gold after trade-in. You can't afford it.`
					: r.reason === 'tier-too-high'
						? 'You are not skilled enough to wield that weapon yet.'
						: r.reason === 'already-equipped'
							? "You're already wielding that."
							: 'No such weapon.'
			);
			return;
		}
		showToast(
			'ok',
			`MightyE takes your old blade and hands you a fresh one — ${r.netCost} gold (trade-in ${r.tradeIn}).`
		);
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
		<h2 class="font-display text-2xl text-[var(--color-gold)]">MightyE's Weapons</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			A bald, goateed warrior leans on the counter — and on a claymore that gleams nearly as
			brightly.
		</p>
	</header>

	<SceneFrame title="MightyE's Weapons" caption="Steel arrayed for any coin.">
		<WeaponShopScene />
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
			statLabel="attack"
			emptyMessage="MightyE eyes you. 'Come back when you've grown a bit, eh?'"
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
