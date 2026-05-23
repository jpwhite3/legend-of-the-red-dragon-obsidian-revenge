<script lang="ts">
	import HpBar from '$components/ui/HpBar.svelte';
	import { HealerScene, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { formatGold } from '$lib/util/fmt';
	import { onMount } from 'svelte';

	type Toast = { kind: 'ok' | 'err' | 'info'; text: string };

	let toast = $state<Toast | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const player = $derived(game.state?.player ?? null);
	const romance = $derived(game.state?.romance ?? null);
	const quote = $derived(game.healerQuote());
	const atFullHp = $derived(!!player && player.hp >= player.maxHp);
	const isAlive = $derived(player?.alive ?? false);
	// The healer's art reflects the patient. At full HP it looks restful;
	// when wounded the room feels darker and bandages crowd the bench;
	// once dead, the hut is cold — you can't walk in.
	const healerStage = $derived<'ready' | 'wounded' | 'deceased'>(
		!isAlive
			? 'deceased'
			: player && player.hp / player.maxHp <= 1 / 3
				? 'wounded'
				: 'ready'
	);
	const sceneCaption = $derived(
		healerStage === 'deceased'
			? 'No fire, no kettle. The healer waits for someone she can save.'
			: healerStage === 'wounded'
				? 'A bowl of bloodied water. The healer reaches for a fresh roll of linen.'
				: 'Shelves of bottled cures. A mortar still warm.'
	);
	const percents: number[] = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10];
	const stdCount = $derived(romance?.stds.length ?? 0);
	const cureCost = $derived(stdCount > 0 ? game.cureStdCost() : 0);
	const canAffordCure = $derived(!!player && player.gold >= cureCost);

	function buy(pct: number): void {
		const r = game.payHealer(pct);
		if (!r.ok) {
			if (r.reason === 'full-hp') showToast('info', 'You are already at full health.');
			else if (r.reason === 'not-enough-gold')
				showToast('err', `That potion costs ${formatGold(r.cost)} gold. You don't have enough.`);
			else showToast('err', 'Invalid potion.');
			return;
		}
		showToast('ok', `Healed ${r.healed} HP for ${formatGold(r.cost)} gold.`);
	}

	function showToast(kind: Toast['kind'], text: string): void {
		toast = { kind, text };
	}

	function cureAilments(): void {
		const r = game.cureStds();
		if (!r.ok) {
			if (r.reason === 'no-ailments') showToast('info', 'You are not ailing today.');
			else if (r.reason === 'not-enough-gold')
				showToast('err', `You need ${formatGold(r.cost)} gold to cure your ailment.`);
			return;
		}
		showToast(
			'ok',
			`The healer cleared ${r.cleared.join(', ')} for ${formatGold(r.cost)} gold.`
		);
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Blades Boulevard
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Healer's Hut</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Smoke, herbs, and a grizzled old creature wielding a gnarled staff.
		</p>
	</header>

	<SceneFrame title="The Healer's Hut" caption={sceneCaption}>
		<HealerScene stage={healerStage} />
	</SceneFrame>

	{#if !player || !game.state || !quote}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else if !isAlive}
		<div class="panel space-y-2">
			<p>
				The old creature peers at your corpse and shakes its head: "<em>Past my help, you are.</em>"
			</p>
			<p class="text-[var(--color-fg-muted)] text-sm">Return tomorrow when you live again.</p>
			<a href="/town/" class="btn">Return to Town</a>
		</div>
	{:else}
		<div class="panel space-y-2">
			<HpBar current={player.hp} max={player.maxHp} label="Your wounds" variant="player" />
			<p class="text-[var(--color-fg-soft)] text-sm">
				Gold on hand: <span class="font-mono">{formatGold(player.gold)}</span>
			</p>
		</div>

		{#if atFullHp}
			<div class="panel">
				<p class="text-[var(--color-fg-soft)] text-sm">
					"<em>Need a potion, you do not. Wonder why you bother me, I do.</em>"
				</p>
				<p class="text-[var(--color-fg-muted)] mt-2 text-xs italic">You are at full health.</p>
			</div>
		{:else}
			<div class="panel space-y-3">
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">Potions</h3>
				<p class="text-[var(--color-fg-soft)] text-sm">
					Each potion heals a percentage of your <em>missing</em> HP. The full draught costs
					<span class="font-mono">{formatGold(quote.full)}</span> gold; bargain bottles cost less.
				</p>
				<ul class="grid gap-2 sm:grid-cols-2">
					{#each percents as pct (pct)}
						{@const cost = quote.partial(pct)}
						{@const affordable = player.gold >= cost}
						<li>
							<button
								class="panel-inset hover:bg-[color-mix(in_srgb,var(--color-bg-raised)_60%,transparent)] flex w-full items-center justify-between gap-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50"
								onclick={() => buy(pct)}
								disabled={!affordable}
								title={affordable
									? undefined
									: `You need ${formatGold(cost - player.gold)} more gold for this potion.`}
							>
								<span class="font-display text-base">
									{pct === 100 ? 'Complete healing' : `${pct}% potion`}
								</span>
								<span class="font-mono text-sm" class:text-[var(--color-blood)]={!affordable}>
									{formatGold(cost)} gold
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if stdCount > 0}
			<div class="panel space-y-2 border-[var(--color-blood)]" data-testid="cure-ailment-panel">
				<h3 class="font-display tracking-wider text-[var(--color-blood)]">Ailments</h3>
				<p class="text-[var(--color-fg-soft)] text-sm">
					You currently carry:
					<span class="font-mono">{romance?.stds.join(', ')}</span>.
				</p>
				<p class="text-[var(--color-fg-muted)] text-sm">
					A single burning treatment clears every ailment at once.
				</p>
				<button
					class="btn btn-danger w-full"
					onclick={cureAilments}
					disabled={!canAffordCure}
					data-testid="cure-ailment-btn"
				>
					Cure all — {formatGold(cureCost)} gold
				</button>
				{#if !canAffordCure}
					<p class="text-[var(--color-fg-muted)] text-xs italic">
						You need {formatGold(cureCost - (player?.gold ?? 0))} more gold.
					</p>
				{/if}
			</div>
		{/if}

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
