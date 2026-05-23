<script lang="ts">
	import { SceneFrame, WarriorBannerScene } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { masterForLevel } from '$lib/content';
	import { MAX_LEVEL } from '$game/constants';
	import { formatGold } from '$lib/util/fmt';
	import { onMount } from 'svelte';

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const p = $derived(game.state?.player);
	const d = $derived(game.state?.daily);
	const titleInfo = $derived(game.currentTitle());
	const xpRequired = $derived(game.xpRequired());
	const xpDisplay = $derived(
		xpRequired === null || xpRequired === Number.POSITIVE_INFINITY ? null : xpRequired
	);
	const currentMaster = $derived(p && p.level <= MAX_LEVEL ? masterForLevel(p.level) : undefined);
	const gate = $derived(game.masterGate());
	const readyToChallenge = $derived(gate?.ok === true);
	const bannerCaption = $derived(
		!p
			? ''
			: !p.alive
				? 'Carved on the chapel wall.'
				: titleInfo
					? `"${titleInfo.rendered}"`
					: `${p.gender} ${p.race} ${p.className}`
	);
</script>

<section class="space-y-4">
	<header>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">Warrior Stats</h2>
	</header>

	{#if p}
		<SceneFrame title={p.name} caption={bannerCaption}>
			<WarriorBannerScene
				className={p.className}
				level={p.level}
				dragonKills={p.dragonKills}
				alive={p.alive}
			/>
		</SceneFrame>
	{/if}

	{#if !game.hasWarrior || !p || !d}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else}
		<div class="panel space-y-2">
			<div class="flex items-baseline justify-between">
				<h3 class="font-display text-xl text-[var(--color-fg)]">{p.name}</h3>
				<span class="text-[var(--color-fg-muted)] text-xs">Day {d.day}</span>
			</div>
			<div class="text-[var(--color-fg-soft)] text-sm">
				Level {p.level}
				{p.gender}
				{p.race}
				{p.className}
			</div>
			{#if titleInfo}
				<div class="text-[var(--color-gold)] text-sm italic">
					&ldquo;{titleInfo.rendered}&rdquo;
				</div>
			{/if}
		</div>

		<div class="grid gap-3 sm:grid-cols-2">
			<div class="panel space-y-1">
				<h4 class="font-display text-sm tracking-wider text-[var(--color-gold)]">Vital</h4>
				<div class="flex justify-between text-sm">
					<span>HP</span><span class="font-mono">{p.hp} / {p.maxHp}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>Attack</span><span class="font-mono">{p.attack}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>Defense</span><span class="font-mono">{p.defense}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>XP</span>
					<span class="font-mono">
						{p.xp}{xpDisplay !== null ? ` / ${xpDisplay}` : ''}
					</span>
				</div>
			</div>

			<div class="panel space-y-1">
				<h4 class="font-display text-sm tracking-wider text-[var(--color-gold)]">Coin</h4>
				<div class="flex justify-between text-sm">
					<span>Gold (on hand)</span><span class="font-mono">{formatGold(p.gold)}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>Gold (banked)</span><span class="font-mono">{formatGold(p.bank)}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>Gems</span><span class="font-mono">{p.gems}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>Charm</span><span class="font-mono">{p.charm}</span>
				</div>
			</div>

			<div class="panel space-y-1">
				<h4 class="font-display text-sm tracking-wider text-[var(--color-gold)]">Gear</h4>
				<div class="flex justify-between text-sm">
					<span>Weapon</span><span class="font-mono">{p.weaponName}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>Armor</span><span class="font-mono">{p.armorName}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>Dragons slain</span><span class="font-mono">{p.dragonKills}</span>
				</div>
			</div>

			<div class="panel space-y-1">
				<h4 class="font-display text-sm tracking-wider text-[var(--color-gold)]">Today</h4>
				<div class="flex justify-between text-sm">
					<span>Forest fights used</span><span class="font-mono">{d.forestFights}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>Master fight</span><span class="font-mono"
						>{d.masterFightUsed ? 'used' : 'available'}</span
					>
				</div>
			</div>
		</div>

		<div class="panel space-y-1">
			<h4 class="font-display text-sm tracking-wider text-[var(--color-gold)]">Skill points</h4>
			{#each ['Death Knight', 'Mystical', 'Thieving'] as const as cls}
				<div class="flex justify-between text-sm">
					<span
						class={p.className === cls ? 'text-[var(--color-fg)]' : 'text-[var(--color-fg-muted)]'}
					>
						{cls}{p.className === cls ? ' (active)' : ''}
					</span>
					<span class="font-mono">{p.skillPoints[cls]} / 40</span>
				</div>
			{/each}
		</div>

		{#if currentMaster}
			<div class="panel space-y-1">
				<h4 class="font-display text-sm tracking-wider text-[var(--color-gold)]">
					Master training
				</h4>
				<div class="flex justify-between text-sm">
					<span>Current master</span>
					<span class="font-mono">{currentMaster.name}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span>Status</span>
					{#if readyToChallenge}
						<span class="text-[var(--color-success)] font-mono">ready</span>
					{:else if d.masterFightUsed}
						<span class="text-[var(--color-fg-muted)] font-mono">used today</span>
					{:else}
						<span class="text-[var(--color-fg-muted)] font-mono">need more XP</span>
					{/if}
				</div>
				<a href="/town/training/" class="btn mt-2 w-full">Visit the training grounds</a>
			</div>
		{:else if p.level > MAX_LEVEL}
			<div class="panel space-y-1">
				<h4 class="font-display text-sm tracking-wider text-[var(--color-gold)]">
					Master training
				</h4>
				<p class="text-[var(--color-fg-soft)] text-sm italic">
					You have outgrown all masters. The Red Dragon awaits.
				</p>
			</div>
		{/if}

		<a class="btn" href="/town/">Return to Town</a>
	{/if}
</section>
