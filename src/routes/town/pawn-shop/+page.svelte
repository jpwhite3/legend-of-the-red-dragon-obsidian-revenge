<script lang="ts">
	import { PawnShopScene, Portrait, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { formatGold } from '$lib/util/fmt';
	import { onMount } from 'svelte';

	type Toast = { kind: 'ok' | 'err' | 'info'; text: string };

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
		game.ensurePawnInventory();
	});

	const view = $derived(game.pawnShopView());
	let toast = $state<Toast | null>(null);
	let sellAmount = $state(1);

	function showToast(kind: Toast['kind'], text: string): void {
		toast = { kind, text };
	}

	function sell(): void {
		const r = game.pawnSellGems(sellAmount);
		if (r.ok) {
			showToast(
				'ok',
				`Sold ${r.sold} gem${r.sold === 1 ? '' : 's'} for ${formatGold(r.gold)} gold.`
			);
		} else if (r.reason === 'no-gems') {
			showToast('err', "You don't have that many gems.");
		} else {
			showToast('err', 'Pick a positive amount.');
		}
	}

	function sellAll(): void {
		if (!view) return;
		sellAmount = view.gems;
		sell();
	}

	function buy(name: string): void {
		const r = game.pawnBuy(name);
		if (r.ok) {
			showToast('ok', `You walk out with ${name} (net ${formatGold(r.netCost)} gold).`);
		} else if (r.reason === 'not-enough-gold') {
			showToast('err', `You need ${formatGold(r.netCost)} gold for that.`);
		} else if (r.reason === 'tier-too-high') {
			showToast('info', "It's beyond your level — the broker won't part with it.");
		} else if (r.reason === 'already-equipped') {
			showToast('info', 'You already wear that one.');
		} else {
			showToast('err', "It's gone — someone else got there first.");
		}
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Market Street
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Pawn Shop</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			"I take everything and give nothing back," the broker grins. "Almost nothing."
		</p>
	</header>

	<SceneFrame
		title="The Pawn Shop"
		caption="A wall of borrowed treasure under a single hanging lantern."
	>
		<PawnShopScene />
	</SceneFrame>

	<div class="panel flex items-center gap-4">
		<div class="h-24 w-24 shrink-0">
			<Portrait who="Pawnbroker" />
		</div>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			The broker squints through his eyepiece. "Show me what you've brought, friend."
		</p>
	</div>

	{#if !view}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else}
		<div class="panel space-y-3">
			<header>
				<h3 class="font-display text-lg">Sell gems</h3>
				<p class="text-[var(--color-fg-muted)] text-xs italic">
					{formatGold(view.gemPrice)} gold per gem. You have {view.gems} gem{view.gems === 1
						? ''
						: 's'}.
				</p>
			</header>
			<div class="flex flex-wrap items-center gap-2">
				<label class="font-mono text-sm">
					Amount
					<input
						class="ml-2 w-16 rounded bg-[var(--color-bg-raised)] px-2 py-1 text-right font-mono"
						type="number"
						min="1"
						max={view.gems}
						bind:value={sellAmount}
					/>
				</label>
				<button
					class="btn btn-primary"
					onclick={sell}
					disabled={view.gems === 0}
					data-testid="pawn-sell-btn">Sell</button
				>
				<button
					class="btn"
					onclick={sellAll}
					disabled={view.gems === 0}
					data-testid="pawn-sell-all-btn"
				>
					Sell all ({view.gems})
				</button>
			</div>
		</div>

		<div class="panel space-y-3">
			<header>
				<h3 class="font-display text-lg">Today's used inventory</h3>
				<p class="text-[var(--color-fg-muted)] text-xs italic">
					Three odd items rotate in each dawn. The broker is happy to discount them.
				</p>
			</header>
			{#if view.rows.length === 0}
				<p class="text-[var(--color-fg-muted)] text-sm italic">The shelves are bare today.</p>
			{:else}
				<ul class="space-y-2" data-testid="pawn-rows">
					{#each view.rows as r}
						<li class="panel-inset flex items-center justify-between gap-3">
							<div>
								<div class="font-display text-sm">{r.row.name}</div>
								<div class="text-[var(--color-fg-muted)] text-xs">
									{r.row.kind === 'weapon' ? 'Weapon' : 'Armor'} · tier {r.row.tier}
								</div>
								<div class="font-mono text-xs">
									Price <span class="text-[var(--color-gold)]">{formatGold(r.row.price)}g</span>
									· trade-in
									<span class="text-[var(--color-success)]"
										>{formatGold(
											r.row.kind === 'weapon' ? view.weaponTradeIn : view.armorTradeIn
										)}g</span
									>
									· net <span class="text-[var(--color-gold)]">{formatGold(r.netCost)}g</span>
								</div>
							</div>
							<button
								class="btn"
								onclick={() => buy(r.row.name)}
								disabled={!r.affordable || r.currentlyEquipped}
								data-testid="pawn-buy-btn"
							>
								{r.currentlyEquipped ? 'Equipped' : r.affordable ? 'Buy' : 'Too poor'}
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		{#if toast}
			<p
				class="text-sm"
				class:text-[var(--color-success)]={toast.kind === 'ok'}
				class:text-[var(--color-blood)]={toast.kind === 'err'}
				class:text-[var(--color-fg-muted)]={toast.kind === 'info'}
				role="status"
				aria-live="polite"
			>
				{toast.text}
			</p>
		{/if}
	{/if}

	<a href="/town/" class="btn">Return to Town</a>
</section>
