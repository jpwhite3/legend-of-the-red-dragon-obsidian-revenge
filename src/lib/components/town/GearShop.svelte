<script lang="ts">
	import type { GearQuote, ShopRow } from '$game/engine/economy';
	import { formatGold } from '$lib/util/fmt';

	type Props = {
		quote: GearQuote;
		rows: readonly ShopRow[];
		gold: number;
		level: number;
		statLabel: string;
		emptyMessage: string;
		onbuy: (name: string) => void;
	};

	let { quote, rows, gold, level, statLabel, emptyMessage, onbuy }: Props = $props();

	const grouped = $derived.by(() => {
		const byTier = new Map<number, ShopRow[]>();
		for (const row of rows) {
			const list = byTier.get(row.item.tier) ?? [];
			list.push(row);
			byTier.set(row.item.tier, list);
		}
		return [...byTier.entries()].sort((a, b) => a[0] - b[0]);
	});
</script>

<div class="panel space-y-2 text-sm">
	<div class="grid gap-x-4 gap-y-1 sm:grid-cols-2">
		<span>
			Currently equipped:
			<span class="font-mono">{quote.currentName}</span>
			{#if quote.currentTier > 0}
				(tier {quote.currentTier}, +{quote.currentBonus} {statLabel})
			{/if}
		</span>
		<span>
			Trade-in value: <span class="font-mono">{formatGold(quote.tradeIn)}</span> gold
		</span>
		<span>
			Gold on hand: <span class="font-mono">{formatGold(gold)}</span>
		</span>
		<span>
			Warrior level: <span class="font-mono">{level}</span>
		</span>
	</div>
</div>

{#if rows.length === 0}
	<div class="panel">
		<p class="text-[var(--color-fg-muted)] text-sm italic">{emptyMessage}</p>
	</div>
{:else}
	{#each grouped as [tier, tierRows] (tier)}
		<section class="panel space-y-2">
			<h3 class="font-display tracking-wider text-[var(--color-gold)]">
				Tier {tier}
				<span class="text-[var(--color-fg-muted)] text-xs"
					>· list price {formatGold(tierRows[0]?.item.price ?? 0)} gold</span
				>
			</h3>
			<ul class="grid gap-2 sm:grid-cols-2">
				{#each tierRows as row (row.item.name)}
					{@const itemBonusValue = row.item.bonus ?? row.item.tier}
					{@const wouldDowngrade = row.bonusDelta < 0}
					<li>
						<button
							type="button"
							class="panel-inset hover:bg-[color-mix(in_srgb,var(--color-bg-raised)_60%,transparent)] flex w-full items-center justify-between gap-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50"
							class:opacity-50={(!row.affordable || wouldDowngrade) && !row.currentlyEquipped}
							onclick={() => onbuy(row.item.name)}
							disabled={!row.affordable || row.currentlyEquipped || wouldDowngrade}
							title={row.currentlyEquipped
								? 'Currently equipped'
								: wouldDowngrade
									? `Would lower your ${statLabel} by ${-row.bonusDelta}`
									: !row.affordable
										? 'Not enough gold'
										: ''}
						>
							<div>
								<div class="font-display text-base">
									{row.item.name}
									{#if row.currentlyEquipped}
										<span
											class="ml-1 rounded-full border border-[var(--color-gold)] px-1.5 py-0.5 text-[0.65rem] tracking-wider text-[var(--color-gold)] uppercase"
										>
											equipped
										</span>
									{/if}
								</div>
								<div class="text-[var(--color-fg-muted)] text-xs">
									+{itemBonusValue} {statLabel}
									{#if !row.currentlyEquipped}
										<span
											class:text-[var(--color-success)]={row.bonusDelta > 0}
											class:text-[var(--color-blood)]={row.bonusDelta < 0}
										>
											({row.bonusDelta >= 0 ? '+' : ''}{row.bonusDelta} vs equipped)
										</span>
									{/if}
								</div>
							</div>
							<div class="text-right">
								<div class="font-mono text-sm">
									{formatGold(row.netCost)} gold
								</div>
								<div class="text-[var(--color-fg-muted)] text-xs">
									list {formatGold(row.item.price)}
								</div>
							</div>
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
{/if}
