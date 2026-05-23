<script lang="ts">
	import { SceneFrame, TownScene } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { isObsidianReady } from '$game/engine/quest';
	import { hasPlotPoint } from '$game/engine/quest';
	import { CAVERN_LEVEL_GATE, MAX_LEVEL, TURNS_PER_DAY } from '$game/constants';

	type Location = {
		href: string;
		label: string;
		tagline: string;
		/** Optional gate. Falsey means the location is hidden until unlocked. */
		visible?: boolean;
	};
	type District = {
		name: string;
		flavor: string;
		locations: Location[];
	};

	const quest = $derived(game.state?.quest ?? null);
	const redDragonDefeated = $derived(quest?.redDragonDefeated ?? false);
	const heartforgeKnown = $derived(quest ? hasPlotPoint(game.state!, 'heartforge') : false);
	const obsidianReady = $derived(game.state ? isObsidianReady(game.state) : false);
	const player = $derived(game.state?.player ?? null);
	const romance = $derived(game.state?.romance ?? null);
	const daily = $derived(game.state?.daily ?? null);
	const playerLevel = $derived(player?.level ?? 0);
	// Derive a 4-phase day cycle from forest turns remaining. A fresh day
	// (TURNS_PER_DAY turns) reads as dawn; full exhaustion reads as night.
	// This gives the town hub a visible heartbeat without storing a clock.
	const turnsLeft = $derived(daily?.turns ?? TURNS_PER_DAY);
	const turnRatio = $derived(Math.max(0, Math.min(1, turnsLeft / TURNS_PER_DAY)));
	const dayPhase = $derived<'dawn' | 'day' | 'dusk' | 'night'>(
		turnRatio >= 0.85 ? 'dawn' : turnRatio >= 0.55 ? 'day' : turnRatio >= 0.2 ? 'dusk' : 'night'
	);
	const sceneCaption = $derived(
		dayPhase === 'dawn'
			? 'Smoke from the bakery, the watch changing shifts.'
			: dayPhase === 'day'
				? 'Awnings up, the bell of the smithy keeping time.'
				: dayPhase === 'dusk'
					? 'Lanterns being lit. The day cools toward evening.'
					: 'The lanterns are lit; the town stirs.'
	);
	// Hide the cottage / townhouse tiles for the gender that can't propose.
	// The cottage / house pages themselves still gate (and show flavor) — this
	// keeps the hub from looking like it's offering a flirt that will reject.
	// Spouse is locked once married, so the loser's tile is always hidden then.
	const married = $derived(romance?.married ?? false);
	const violetVisible = $derived(
		player?.gender === 'Male' && (!married || romance?.spouse === 'violet')
	);
	const barakVisible = $derived(
		player?.gender === 'Female' && (!married || romance?.spouse === 'barak')
	);
	// The Red Dragon refuses to fight you below MAX_LEVEL+1, but a lvl-13/14
	// preview tile is part of the build-up. Surface it once the player has
	// dropped a couple of trainers, not at level 1.
	const dragonVisible = $derived(playerLevel >= MAX_LEVEL - 2);
	// The chronicler tile is purely a teaser for the Mate's Revenge plot pre-
	// Red-Dragon — hide it until the player at least sees the dragon coming,
	// matching how /quest/ refuses to render plot points pre-RD.
	const questVisible = $derived(playerLevel >= MAX_LEVEL - 2 || redDragonDefeated);

	const districts = $derived<District[]>([
		{
			name: 'City Gates',
			flavor: 'Where adventures begin and lives are wagered.',
			locations: [
				{ href: '/forest/', label: 'Forest', tagline: 'Hunt monsters, gain experience' },
				{
					href: '/cavern/',
					label: 'LORD Cavern',
					tagline: 'A second realm of dangers',
					visible: playerLevel >= CAVERN_LEVEL_GATE
				}
			]
		},
		{
			name: 'Market Street',
			flavor: 'The clink of coin and the haggle of merchants.',
			locations: [
				{ href: '/town/weapons/', label: 'Weaponry', tagline: 'Buy and trade weapons' },
				{ href: '/town/armor/', label: 'Armor', tagline: 'Plate, mail, and leather' },
				{ href: '/town/bank/', label: 'Bank', tagline: 'Deposit and earn interest' },
				{ href: '/town/pawn-shop/', label: 'Pawn Shop', tagline: 'Sell anything for coin' }
			]
		},
		{
			name: 'Tavern Street',
			flavor: 'Songs, secrets, and the warmth of company.',
			locations: [
				{ href: '/town/inn/', label: 'The Inn', tagline: 'Rest, dine, and flirt' },
				{ href: '/town/gypsy/', label: 'Gypsy Seer', tagline: 'Whispers from the dead' },
				{
					href: '/town/violets-cottage/',
					label: "Violet's Cottage",
					tagline: 'A quiet retreat',
					visible: violetVisible
				},
				{
					href: '/town/baraks-house/',
					label: "Barak's House",
					tagline: 'Cards and company',
					visible: barakVisible
				}
			]
		},
		{
			name: 'Blades Boulevard',
			flavor: 'Where warriors hone their craft.',
			locations: [
				{ href: '/town/training/', label: 'Warrior Training', tagline: 'Challenge your master' },
				{ href: '/town/healer/', label: 'Healer', tagline: 'Mend your wounds' }
			]
		},
		{
			name: 'Town Square',
			flavor: 'A gallows-board, a well, and the day\u2019s news.',
			locations: [
				{ href: '/news/', label: 'Daily News', tagline: 'Heralds and your recent deeds' },
				{ href: '/stats/', label: 'Stat Sheet', tagline: 'Inspect your warrior' },
				{
					href: '/quest/',
					label: redDragonDefeated ? 'Mate\u2019s Revenge' : 'The Chronicler',
					tagline: redDragonDefeated
						? 'Plot points and dark riddles'
						: 'Songs and stories of the realm',
					visible: questVisible
				},
				{
					href: '/dragon/',
					label: 'The Dragon Cave',
					tagline: 'Where legends meet their end',
					visible: dragonVisible
				},
				{
					href: '/dragon/obsidian/',
					label: 'The Mate\u2019s Lair',
					tagline: 'A black cliff above the sea',
					// Only reveal the Obsidian path once it's actually unlocked.
					visible: obsidianReady
				},
				{
					href: '/town/smith/',
					label: 'The Heartforge',
					tagline: 'A smithy under the cliff',
					visible: heartforgeKnown
				},
				{ href: '/hall-of-fame/', label: 'Hall of Fame', tagline: 'Heroes long remembered' }
			]
		}
	]);
</script>

<section class="space-y-6">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			You are in
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Town of Tradeway</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Cobblestones, lantern-light, and the distant beat of dragon-wing.
		</p>
	</header>

	<SceneFrame title="The Town of Tradeway" caption={sceneCaption}>
		<TownScene phase={dayPhase} />
	</SceneFrame>

	{#each districts as district}
		<section class="panel space-y-3">
			<header>
				<h3 class="font-display text-lg text-[var(--color-gold)]">{district.name}</h3>
				<p class="text-[var(--color-fg-muted)] text-xs italic">{district.flavor}</p>
			</header>
			<ul class="grid gap-2 sm:grid-cols-2">
				{#each district.locations.filter((l) => l.visible !== false) as loc}
					<li>
						<a
							href={loc.href}
							class="panel-inset hover:bg-[color-mix(in_srgb,var(--color-bg-raised)_60%,transparent)] flex items-center justify-between gap-3 transition"
						>
							<div>
								<div class="font-display text-base">{loc.label}</div>
								<div class="text-[var(--color-fg-muted)] text-xs">{loc.tagline}</div>
							</div>
							<span aria-hidden="true" class="text-[var(--color-gold)]">›</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</section>
