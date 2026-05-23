<script lang="ts">
	import HpBar from '$components/ui/HpBar.svelte';
	import GraveyardPanel from '$components/ui/GraveyardPanel.svelte';
	import FightLayout from '$components/ui/FightLayout.svelte';
	import { ForestScene, MonsterArt, OutcomeArt, SceneFrame } from '$lib/components/art';
	import { audio } from '$lib/audio/audio';
	import { game } from '$game/stores/game.svelte';
	import { onMount } from 'svelte';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;
	let lastResolution = $state<'victory' | 'defeat' | null>(null);
	let lastVictory = $state<{
		gold: number;
		xp: number;
		gem: boolean;
		flawlessExtraTurn: boolean;
	} | null>(null);
	let lastDefeat = $state<{ goldLost: number; xpLost: number } | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const player = $derived(gs?.player ?? null);
	const turns = $derived(gs?.daily.turns ?? 0);
	const combat = $derived(gs?.world.combat ?? null);
	const isAlive = $derived(player?.alive ?? false);
	const canSearch = $derived(isAlive && turns > 0 && !combat);
	// Outhouse has its own level-3 gate (`OUTHOUSE_LEVEL_GATE`). Hide the
	// link entirely until the player can actually use it; the page itself
	// still shows a friendly "the door refuses to budge" message if you
	// arrive via direct URL below the gate.
	const outhouseVisible = $derived((player?.level ?? 0) >= 3);
	// Forest tone darkens with the run: long-veteran warriors see a more
	// hostile woods. 3+ dragon kills tilts it cursed; mid-game veterans look
	// haunted; everyone else gets the canonical lush forest.
	const forestStage = $derived<'lush' | 'haunted' | 'cursed'>(
		(player?.dragonKills ?? 0) >= 3 ? 'cursed' : (player?.dragonKills ?? 0) >= 1 ? 'haunted' : 'lush'
	);
	const sceneCaption = $derived(
		forestStage === 'cursed'
			? 'The path watches you back. The leaves remember.'
			: forestStage === 'haunted'
				? 'A path winds away into hooded shadow. Something has marked these trees.'
				: 'A path winds away into hooded shadow.'
	);
	const inFight = $derived(combat !== null && combat.resolved === null);
	const showResolution = $derived(combat !== null && combat.resolved !== null);
	const mode = $derived<'idle' | 'fight' | 'resolution'>(
		inFight ? 'fight' : showResolution ? 'resolution' : 'idle'
	);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) {
			flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
		}
		if (flashLines.length > 60) flashLines.splice(0, flashLines.length - 60);
	}

	function search(): void {
		if (!canSearch) return;
		lastResolution = null;
		lastVictory = null;
		lastDefeat = null;
		const outcome = game.searchForest();
		if (outcome.kind === 'no-turns') return;
		appendFlash(outcome.events);
		if (outcome.kind === 'encounter' && outcome.defeat) {
			lastResolution = 'defeat';
			lastDefeat = outcome.defeat;
			void audio.sfx('defeat');
		}
	}

	function attack(): void {
		if (!inFight) return;
		const round = game.attack();
		appendFlash(round.events);
		void audio.sfx('slash');
		if (round.resolved === 'victory') {
			lastResolution = 'victory';
			lastVictory = round.victory ?? null;
			void audio.sfx('victory');
			if (round.victory?.gem) void audio.sfx('gem');
		} else if (round.resolved === 'defeat') {
			lastResolution = 'defeat';
			lastDefeat = round.defeat ?? null;
			void audio.sfx('defeat');
		}
	}

	function run(): void {
		if (!inFight) return;
		const r = game.run();
		appendFlash(r.events);
		if (r.fled) {
			flashLines.push({
				id: ++flashKey,
				kind: 'system',
				text: 'You return to the trail, panting.'
			});
		} else if (r.resolved === 'defeat') {
			lastResolution = 'defeat';
			lastDefeat = r.defeat ?? null;
		}
	}

	function continueAfterFight(): void {
		game.continueAfterFight();
	}

	function rest(): void {
		game.advanceDay();
		flashLines = [];
		lastResolution = null;
		lastVictory = null;
		lastDefeat = null;
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			You step into
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Whispering Woods</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Dappled light, rustling leaves, and the smell of something feral.
		</p>
	</header>

	{#if gs && player}
		{#if !isAlive}
			<SceneFrame title="The Whispering Woods" caption={sceneCaption}>
				<ForestScene stage={forestStage} />
			</SceneFrame>
			<GraveyardPanel onrest={rest} />
		{:else}
			<FightLayout {mode} lines={flashLines} logTestid="combat-log">
				{#snippet scene()}
					<SceneFrame title="The Whispering Woods" caption={sceneCaption}>
						<ForestScene stage={forestStage} />
					</SceneFrame>
				{/snippet}

				{#snippet combatants()}
					{#if combat && inFight}
						<div data-testid="combat-panel" class="space-y-3">
							<div class="flex items-start gap-3">
								<div class="h-16 w-16 shrink-0 sm:h-20 sm:w-20">
									<MonsterArt name={combat.enemy.name} />
								</div>
								<div class="min-w-0 flex-1 space-y-2">
									<div class="space-y-0.5">
										<h3
											class="font-display text-base text-[var(--color-accent)] sm:text-lg"
											data-testid="enemy-name"
										>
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
							<HpBar
								current={player.hp}
								max={player.maxHp}
								label={player.name}
								variant="player"
							/>
						</div>
					{/if}
				{/snippet}

				{#snippet idle()}
					<div class="panel space-y-3">
						<HpBar current={player.hp} max={player.maxHp} label={player.name} variant="player" />
						<div class="flex items-center justify-between text-sm">
							<span class="text-[var(--color-fg-muted)]">Forest fights remaining</span>
							<span class="font-mono text-[var(--color-gold)]" data-testid="forest-turns">
								{turns}
							</span>
						</div>
						<button
							class="btn btn-primary w-full"
							type="button"
							onclick={search}
							disabled={!canSearch}
							data-testid="search-btn"
						>
							{turns > 0 ? 'Look for trouble' : 'You are exhausted'}
						</button>
						{#if turns === 0}
							<button class="btn w-full" type="button" onclick={rest}>Sleep until dawn</button>
						{/if}
						{#if outhouseVisible}
							<a class="btn btn-ghost w-full" href="/forest/outhouse/">Visit the Outhouse</a>
						{/if}
						<a class="btn btn-ghost w-full" href="/town/">Return to Town</a>
					</div>
				{/snippet}

				{#snippet actions()}
					{#if inFight}
						<div class="grid gap-2 sm:grid-cols-2">
							<button
								class="btn btn-danger"
								type="button"
								onclick={attack}
								data-testid="attack-btn"
							>
								Attack
							</button>
							<button class="btn" type="button" onclick={run} data-testid="run-btn">
								Run away
							</button>
						</div>
					{/if}
				{/snippet}

				{#snippet resolution()}
					{#if lastResolution === 'victory' && lastVictory}
						<div
							class="panel space-y-2 border-[var(--color-gold)]"
							data-testid="victory-panel"
						>
							<h3 class="font-display text-lg text-[var(--color-gold)]">Victory!</h3>
							{#if combat?.enemy.winText}
								<p class="text-[var(--color-fg-soft)] text-sm italic">
									"{combat.enemy.winText}"
								</p>
							{/if}
							<dl class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
								<dt class="text-[var(--color-fg-muted)]">Gold gained</dt>
								<dd class="font-mono text-right text-[var(--color-gold)]">
									{lastVictory.gold}
								</dd>
								<dt class="text-[var(--color-fg-muted)]">Experience gained</dt>
								<dd class="font-mono text-right">{lastVictory.xp}</dd>
								{#if lastVictory.gem}
									<dt class="text-[var(--color-gem)]">Gem found!</dt>
									<dd class="text-right text-[var(--color-gem)]">+1</dd>
								{/if}
								{#if lastVictory.flawlessExtraTurn}
									<dt class="text-[var(--color-success)]">Flawless fight</dt>
									<dd class="text-right text-[var(--color-success)]">+1 turn</dd>
								{/if}
							</dl>
							<button
								class="btn btn-primary w-full"
								type="button"
								onclick={continueAfterFight}
							>
								Continue
							</button>
						</div>
					{:else if lastResolution === 'defeat' && lastDefeat}
						<div
							class="panel space-y-3 border-[var(--color-blood)]"
							data-testid="defeat-panel"
						>
							<OutcomeArt
								id="outcome-death"
								alt="The warrior fallen across an executioner's block under cold moonlight"
							/>
							<h3 class="font-display text-lg text-[var(--color-blood)]">
								You have been slain.
							</h3>
							{#if combat?.enemy.loseText}
								<p class="text-[var(--color-fg-soft)] text-sm italic">
									"{combat.enemy.loseText}"
								</p>
							{/if}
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
							<button
								class="btn btn-danger w-full"
								type="button"
								onclick={continueAfterFight}
							>
								To the graveyard
							</button>
						</div>
					{/if}
				{/snippet}
			</FightLayout>
		{/if}
	{:else}
		<p class="text-center text-[var(--color-fg-muted)]">Loading the forest…</p>
	{/if}
</section>
