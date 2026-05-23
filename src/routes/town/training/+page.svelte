<script lang="ts">
	import HpBar from '$components/ui/HpBar.svelte';
	import { SceneFrame, TrainingScene } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { masterForLevel } from '$lib/content';
	import { MAX_LEVEL } from '$game/constants';
	import { onMount } from 'svelte';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;
	let lastResolution = $state<'victory' | 'defeat' | null>(null);
	let lastVictory = $state<{
		masterName: string;
		newLevel: number;
		maxHpDelta: number;
		attackDelta: number;
		defenseDelta: number;
		classSkillName: string;
		classSkillDelta: number;
		classSkillCapped: boolean;
	} | null>(null);
	let lastDefeat = $state<{ masterName: string } | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const player = $derived(gs?.player ?? null);
	const combat = $derived(gs?.world.combat ?? null);
	const inFight = $derived(
		combat !== null && combat.context === 'master' && combat.resolved === null
	);
	const showResolution = $derived(
		combat !== null && combat.context === 'master' && combat.resolved !== null
	);
	const gate = $derived(game.masterGate());
	const xpRequired = $derived(game.xpRequired());
	const peekMaster = $derived(player ? masterForLevel(player.level) : undefined);
	const atCap = $derived((player?.level ?? 0) > MAX_LEVEL);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
		if (flashLines.length > 24) flashLines.splice(0, flashLines.length - 24);
	}

	function challenge(): void {
		flashLines = [];
		lastResolution = null;
		lastVictory = null;
		lastDefeat = null;
		const r = game.challengeMaster();
		if (!r.ok) {
			appendFlash([{ kind: 'system', text: gateMessage(r.gate) }]);
			return;
		}
		appendFlash([{ kind: 'system', text: `${r.masterName} steps onto the practice ring.` }]);
	}

	function attack(): void {
		if (!inFight) return;
		const round = game.attack();
		appendFlash(round.events);
		if (round.resolved === 'victory' && round.masterVictory) {
			lastResolution = 'victory';
			lastVictory = {
				masterName: round.masterVictory.masterName,
				...round.masterVictory.levelUp
			};
		} else if (round.resolved === 'defeat' && round.masterDefeat) {
			lastResolution = 'defeat';
			lastDefeat = round.masterDefeat;
		}
	}

	function leave(): void {
		game.continueAfterFight();
		flashLines = [];
		lastResolution = null;
		lastVictory = null;
		lastDefeat = null;
	}

	function gateMessage(g: NonNullable<ReturnType<typeof game.masterGate>>): string {
		if (g.ok) return '';
		switch (g.reason) {
			case 'no-master':
				return 'No master in the realm can teach you more.';
			case 'cap-reached':
				return 'You have outgrown all masters. The Red Dragon awaits.';
			case 'used-today':
				return 'Your master will not face you twice in one day.';
			case 'not-enough-xp':
				return `You need ${g.xpShort ?? 0} more experience before your master will spar.`;
			case 'dead':
				return 'Past my help, you are. Return tomorrow.';
			case 'in-combat':
				return 'You are already engaged elsewhere.';
		}
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Blades Boulevard
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Training Grounds</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Sand, sweat, and the eyes of fifteen masters watching every footfall.
		</p>
	</header>

	<SceneFrame title="The Training Grounds" caption="Your master watches, staff in hand.">
		<TrainingScene />
	</SceneFrame>

	{#if !player || !gs}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else if showResolution}
		<!-- Resolution panel: master fight outcome -->
		{#if lastResolution === 'victory' && lastVictory}
			<div class="panel space-y-2" data-testid="master-victory-panel">
				<h3 class="font-display text-xl text-[var(--color-success)]">
					You have defeated {lastVictory.masterName}!
				</h3>
				<p class="text-[var(--color-fg-soft)]">
					You advance to <span class="font-mono">level {lastVictory.newLevel}</span>.
				</p>
				<ul class="text-[var(--color-fg-soft)] list-disc space-y-1 pl-5 text-sm">
					<li>+{lastVictory.maxHpDelta} max HP (now {player.maxHp})</li>
					<li>+{lastVictory.attackDelta} attack (now {player.attack})</li>
					<li>+{lastVictory.defenseDelta} defense (now {player.defense})</li>
					{#if lastVictory.classSkillDelta > 0}
						<li>+1 skill point in {lastVictory.classSkillName}</li>
					{:else if lastVictory.classSkillCapped}
						<li class="text-[var(--color-fg-muted)] italic">
							{lastVictory.classSkillName} mastery is at the cap (40 / 40).
						</li>
					{/if}
				</ul>
				<button class="btn btn-primary" onclick={leave}>Bow and depart</button>
			</div>
		{:else if lastResolution === 'defeat' && lastDefeat}
			<div class="panel space-y-2" data-testid="master-defeat-panel">
				<h3 class="font-display text-xl text-[var(--color-blood)]">
					{lastDefeat.masterName} bests you.
				</h3>
				<p class="text-[var(--color-fg-soft)] text-sm">
					A small crowd has gathered. You retrieve your weapon and slink out to the sound of
					boisterous guffaws.
				</p>
				<button class="btn" onclick={leave}>Leave the grounds</button>
			</div>
		{/if}
	{:else if inFight && combat}
		<!-- Combat panel -->
		<div class="panel space-y-2" data-testid="master-combat-panel">
			<div class="flex items-baseline justify-between">
				<h3 class="font-display text-lg text-[var(--color-gold)]">
					vs. {combat.enemy.name}
				</h3>
				<span class="text-[var(--color-fg-muted)] text-xs">
					{combat.enemy.weapon}
				</span>
			</div>
			<HpBar
				current={combat.enemy.hp}
				max={combat.enemy.maxHp}
				label={combat.enemy.name}
				variant="enemy"
			/>
			<HpBar current={player.hp} max={player.maxHp} label="You" variant="player" />
			<div class="flex flex-wrap gap-2">
				<button class="btn btn-primary flex-1" onclick={attack} data-testid="master-attack-btn">
					Attack
				</button>
				<button class="btn" disabled title="Pride forbids fleeing your master"> Run away </button>
			</div>
		</div>
	{:else}
		<!-- Foyer: stats + can-challenge banner -->
		<div class="panel space-y-3">
			<header class="flex items-baseline justify-between">
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">Your standing</h3>
				<span class="text-[var(--color-fg-muted)] text-xs">
					Level {player.level}
				</span>
			</header>
			<HpBar current={player.hp} max={player.maxHp} label="HP" variant="player" />
			<div class="text-[var(--color-fg-soft)] grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
				<span>
					Experience: <span class="font-mono">{player.xp}</span>
					{#if xpRequired !== null && xpRequired !== Number.POSITIVE_INFINITY}
						/ <span class="font-mono">{xpRequired}</span>
					{/if}
				</span>
				<span>Attack: <span class="font-mono">{player.attack}</span></span>
				<span>Defense: <span class="font-mono">{player.defense}</span></span>
				<span>
					{player.className} mastery:
					<span class="font-mono">{player.skillPoints[player.className]}</span> / 40
				</span>
			</div>
		</div>

		{#if atCap}
			<div class="panel space-y-2">
				<p class="text-[var(--color-success)]">
					None in the land are mightier than you. The masters bow as you pass.
				</p>
				<p class="text-[var(--color-fg-soft)] text-sm italic">
					The Red Dragon awaits — challenge it from the town square.
				</p>
			</div>
		{:else if peekMaster}
			<div class="panel space-y-3" data-testid="master-foyer">
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">
					Your master: {peekMaster.name}
				</h3>
				<p class="text-[var(--color-fg-soft)] text-sm italic">
					Wields a <span class="font-mono">{peekMaster.weapon}</span>.
				</p>

				{#if gate?.ok}
					<p class="text-[var(--color-success)] text-sm">
						You sense {peekMaster.name} is ready to face you.
					</p>
					<button
						class="btn btn-primary w-full"
						onclick={challenge}
						data-testid="challenge-master-btn"
					>
						Challenge {peekMaster.name}
					</button>
				{:else if gate}
					<p class="text-[var(--color-fg-muted)] text-sm italic">{gateMessage(gate)}</p>
					<button class="btn w-full" disabled>Challenge {peekMaster.name}</button>
				{/if}
			</div>
		{/if}

		{#if flashLines.length > 0}
			<div
				class="panel-inset font-mono text-xs leading-relaxed"
				data-testid="master-log"
				role="log"
				aria-live="polite"
			>
				{#each flashLines as line (line.id)}
					<div
						class:text-[var(--color-success)]={line.kind === 'reward'}
						class:text-[var(--color-blood)]={line.kind === 'danger'}
						class:text-[var(--color-fg-soft)]={line.kind === 'system' || line.kind === 'flavor'}
					>
						{line.text}
					</div>
				{/each}
			</div>
		{/if}
	{/if}

	<a href="/town/" class="btn">Return to Town</a>
</section>
