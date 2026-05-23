<script lang="ts">
	import HpBar from '$components/ui/HpBar.svelte';
	import GraveyardPanel from '$components/ui/GraveyardPanel.svelte';
	import FightLayout from '$components/ui/FightLayout.svelte';
	import { CavernEntranceScene, MonsterArt, OutcomeArt, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { settings, isMatureUnlocked } from '$game/stores/settings.svelte';
	import { onMount } from 'svelte';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;
	let lastVictory = $state<{ gold: number; xp: number; gem: boolean } | null>(null);
	let lastDefeat = $state<{ goldLost: number; xpLost: number } | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const player = $derived(gs?.player ?? null);
	const combat = $derived(gs?.world.combat ?? null);
	const inFight = $derived(combat !== null && combat.resolved === null);
	const showResolution = $derived(combat !== null && combat.resolved !== null);
	const gate = $derived(game.cavernGate());
	const remaining = $derived(game.cavernFightsRemaining());
	const mode = $derived<'idle' | 'fight' | 'resolution'>(
		inFight ? 'fight' : showResolution ? 'resolution' : 'idle'
	);
	const matureUnlocked = $derived(isMatureUnlocked(gs ?? undefined, settings));

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
		if (flashLines.length > 60) flashLines.splice(0, flashLines.length - 60);
	}

	function descend(): void {
		flashLines = [];
		lastVictory = null;
		lastDefeat = null;
		const r = game.searchCavern();
		if (r.kind === 'gated') {
			appendFlash([{ kind: 'system', text: gateMessage(r.gate) }]);
			return;
		}
		appendFlash(r.events);
	}

	function attack(): void {
		const round = game.attack();
		appendFlash(round.events);
		if (round.resolved === 'victory' && round.victory) {
			lastVictory = {
				gold: round.victory.gold,
				xp: round.victory.xp,
				gem: round.victory.gem
			};
		} else if (round.resolved === 'defeat' && round.defeat) {
			lastDefeat = round.defeat;
		}
	}

	function flee(): void {
		const r = game.run();
		appendFlash(r.events);
		if (r.resolved === 'defeat' && r.defeat) lastDefeat = r.defeat;
	}

	function leaveFight(): void {
		game.continueAfterFight();
		lastVictory = null;
		lastDefeat = null;
	}

	function gateMessage(g: NonNullable<ReturnType<typeof game.cavernGate>>): string {
		if (g.ok) return '';
		switch (g.reason) {
			case 'too-low-level':
				return `The cavern's mouth is sealed by a presence you cannot yet challenge — return after ${g.levelsShort ?? 1} more level${g.levelsShort === 1 ? '' : 's'}.`;
			case 'used-today':
				return 'The cavern has had enough of you for today.';
			case 'in-combat':
				return 'You are already engaged.';
			case 'dead':
				return 'A new dawn must come first.';
		}
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Beneath the world
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The LORD Cavern</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Cold air, the tap-tap of dripping water, and the suggestion of doors that shouldn't open.
		</p>
	</header>

	{#if !player || !gs}
		<SceneFrame
			title="The Cavern Mouth"
			caption="A black archway in the cliff. Old bones at the edge. Warm vapor sighs out."
		>
			<CavernEntranceScene />
		</SceneFrame>
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else if !player.alive}
		<SceneFrame
			title="The Cavern Mouth"
			caption="A black archway in the cliff. Old bones at the edge. Warm vapor sighs out."
		>
			<CavernEntranceScene />
		</SceneFrame>
		<GraveyardPanel />
	{:else}
		<FightLayout {mode} lines={flashLines} logTestid="cavern-log">
			{#snippet scene()}
				<SceneFrame
					title="The Cavern Mouth"
					caption="A black archway in the cliff. Old bones at the edge. Warm vapor sighs out."
				>
					<CavernEntranceScene />
				</SceneFrame>
			{/snippet}

			{#snippet combatants()}
				{#if combat && inFight}
					<div class="flex items-start gap-3">
						<div class="h-16 w-16 shrink-0 sm:h-20 sm:w-20">
							<MonsterArt name={combat.enemy.name} />
						</div>
						<div class="min-w-0 flex-1 space-y-2">
							<div class="space-y-0.5">
								<h3 class="font-display text-base text-[var(--color-accent)] sm:text-lg">
									{combat.enemy.name}
								</h3>
								<p class="text-[var(--color-fg-muted)] text-xs italic">
									Level {combat.enemy.level} · {combat.enemy.weapon}
								</p>
							</div>
							<HpBar
								current={Math.max(0, combat.enemy.hp)}
								max={combat.enemy.maxHp}
								label={combat.enemy.name}
								variant="enemy"
							/>
						</div>
					</div>
					<HpBar current={player.hp} max={player.maxHp} label="You" variant="player" />
				{/if}
			{/snippet}

			{#snippet idle()}
				<div class="panel space-y-3" data-testid="cavern-foyer">
					<HpBar current={player.hp} max={player.maxHp} label="HP" variant="player" />
					<div class="flex items-center justify-between text-sm">
						<span class="text-[var(--color-fg-muted)]">Cavern fights remaining</span>
						<span class="font-mono text-[var(--color-gold)]">{remaining}</span>
					</div>
					{#if gate?.ok}
						<button class="btn btn-primary w-full" onclick={descend} data-testid="descend-btn">
							Descend deeper
						</button>
					{:else if gate}
						<p class="text-[var(--color-fg-muted)] text-sm italic">{gateMessage(gate)}</p>
						<button class="btn w-full" disabled>Descend deeper</button>
					{/if}
					<div class="grid gap-2 sm:grid-cols-2">
						<a class="btn btn-ghost" href="/cavern/old-magician/">Old Magician</a>
						<a class="btn btn-ghost" href="/cavern/waterfall/">Waterfall</a>
						<a class="btn btn-ghost" href="/cavern/diamond-mine/">Diamond Mine</a>
						{#if matureUnlocked}
							<a class="btn btn-ghost" href="/cavern/cavern-women/" data-testid="cavern-women-link">
								Cavern Women
							</a>
						{/if}
					</div>
					<a href="/town/" class="btn">Return to Town</a>
				</div>
			{/snippet}

			{#snippet actions()}
				{#if inFight}
					<div class="grid gap-2 sm:grid-cols-2">
						<button class="btn btn-danger" onclick={attack} data-testid="cavern-attack-btn">
							Attack
						</button>
						<button class="btn" onclick={flee} data-testid="cavern-run-btn">Run away</button>
					</div>
				{/if}
			{/snippet}

			{#snippet resolution()}
				{#if lastVictory}
					<div
						class="panel space-y-2 border-[var(--color-gold)]"
						data-testid="cavern-victory-panel"
					>
						<h3 class="font-display text-lg text-[var(--color-gold)]">Victory!</h3>
						<dl class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
							<dt class="text-[var(--color-fg-muted)]">Gold gained</dt>
							<dd class="font-mono text-right text-[var(--color-gold)]">{lastVictory.gold}</dd>
							<dt class="text-[var(--color-fg-muted)]">Experience gained</dt>
							<dd class="font-mono text-right">{lastVictory.xp}</dd>
							{#if lastVictory.gem}
								<dt class="text-[var(--color-gem)]">Gem found!</dt>
								<dd class="text-right text-[var(--color-gem)]">+1</dd>
							{/if}
						</dl>
						<button class="btn btn-primary w-full" onclick={leaveFight}>
							Continue exploring
						</button>
					</div>
				{:else if lastDefeat}
					<div
						class="panel space-y-3 border-[var(--color-blood)]"
						data-testid="cavern-defeat-panel"
					>
						<OutcomeArt
							id="outcome-death"
							alt="The warrior fallen across an executioner's block under cold moonlight"
						/>
						<h3 class="font-display text-lg text-[var(--color-blood)]">
							You have been slain.
						</h3>
						<dl class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
							<dt class="text-[var(--color-fg-muted)]">Gold lost</dt>
							<dd class="font-mono text-right text-[var(--color-blood)]">
								{lastDefeat.goldLost}
							</dd>
							<dt class="text-[var(--color-fg-muted)]">Experience lost</dt>
							<dd class="font-mono text-right text-[var(--color-blood)]">
								{lastDefeat.xpLost}
							</dd>
						</dl>
						<button class="btn btn-danger w-full" onclick={leaveFight}>
							To the graveyard
						</button>
					</div>
				{/if}
			{/snippet}
		</FightLayout>
	{/if}
</section>
