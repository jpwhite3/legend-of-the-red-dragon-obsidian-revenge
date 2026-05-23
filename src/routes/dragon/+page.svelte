<script lang="ts">
	import HpBar from '$components/ui/HpBar.svelte';
	import GraveyardPanel from '$components/ui/GraveyardPanel.svelte';
	import FightLayout from '$components/ui/FightLayout.svelte';
	import { DragonScene, OutcomeArt, SceneFrame } from '$lib/components/art';
	import { audio } from '$lib/audio/audio';
	import { game } from '$game/stores/game.svelte';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;
	let lastVictory = $state<{
		flawless: boolean;
		dragonKills: number;
		charmDelta: number;
		goldRestart: number;
		gemBonus: number;
	} | null>(null);
	let lastDefeat = $state<{ goldLost: number } | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const player = $derived(gs?.player ?? null);
	const combat = $derived(gs?.world.combat ?? null);
	const inFight = $derived(
		combat !== null && combat.context === 'dragon' && combat.resolved === null
	);
	const showResolution = $derived(
		combat !== null && combat.context === 'dragon' && combat.resolved !== null
	);
	const gate = $derived(game.dragonGate());
	const mode = $derived<'idle' | 'fight' | 'resolution'>(
		inFight ? 'fight' : showResolution ? 'resolution' : 'idle'
	);
	// Once the dragon has been slain at least once, dim the cave art so the
	// header reflects that the lair is no longer the active threat. The
	// challenge button still works (re-fight refreshes daily) — this is just
	// visual feedback that you've been here before.
	const dragonSlain = $derived(gs?.quest.redDragonDefeated ?? false);
	const sceneCaption = $derived(
		dragonSlain
			? 'The walls have cooled. The hoard waits for the next challenger.'
			: 'A wing unfurls. The walls glow with banked fire.'
	);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
		if (flashLines.length > 60) flashLines.splice(0, flashLines.length - 60);
	}

	function challenge(): void {
		flashLines = [];
		lastVictory = null;
		lastDefeat = null;
		const r = game.challengeDragon();
		if (!r.ok) {
			appendFlash([{ kind: 'system', text: gateMessage(r.gate) }]);
			return;
		}
		appendFlash([
			{
				kind: 'flavor',
				text: 'Fighting down every urge to flee, you cautiously enter the cave entrance.'
			},
			{
				kind: 'danger',
				text: 'As you round a corner the great Red Dragon turns its head — picking its teeth with a rib.'
			}
		]);
	}

	function attack(): void {
		if (!inFight) return;
		const round = game.attack();
		appendFlash(round.events);
		void audio.sfx('slash');
		if (round.resolved === 'victory' && round.dragonVictory) {
			lastVictory = {
				flawless: round.dragonVictory.flawless,
				dragonKills: round.dragonVictory.dragonKills,
				charmDelta: round.dragonVictory.charmDelta,
				goldRestart: round.dragonVictory.goldRestart,
				gemBonus: round.dragonVictory.gemBonus
			};
			void audio.sfx('dragon-roar');
			void audio.sfx('victory');
		} else if (round.resolved === 'defeat' && round.dragonDefeat) {
			lastDefeat = round.dragonDefeat;
			void audio.sfx('defeat');
		}
	}

	async function leave(): Promise<void> {
		const wasVictory = !!lastVictory;
		game.continueAfterFight();
		flashLines = [];
		lastVictory = null;
		lastDefeat = null;
		await goto(wasVictory ? '/town/' : '/forest/');
	}

	function gateMessage(g: NonNullable<ReturnType<typeof game.dragonGate>>): string {
		if (g.ok) return '';
		switch (g.reason) {
			case 'not-ready':
				return `You feel the dragon at the edge of your bones, but you must still bring down ${g.levelsShort ?? 1} more level${g.levelsShort === 1 ? '' : 's'} of training first.`;
			case 'used-today':
				return 'The cave is silent today — you have already faced the dragon.';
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
			The Northern Reaches
		</p>
		<h2 class="font-display text-2xl text-[var(--color-blood)]">The Red Dragon</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			The cave breathes ash. Somewhere within, the great beast waits.
		</p>
	</header>

	{#if !player || !gs}
		<SceneFrame title="The Red Dragon's Cave" caption={sceneCaption}>
			<DragonScene variant="red" defeated={dragonSlain} />
		</SceneFrame>
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else if !player.alive}
		<SceneFrame title="The Red Dragon's Cave" caption={sceneCaption}>
			<DragonScene variant="red" defeated={dragonSlain} />
		</SceneFrame>
		<GraveyardPanel />
	{:else}
		<FightLayout {mode} lines={flashLines} logTestid="dragon-log">
			{#snippet scene()}
				<SceneFrame title="The Red Dragon's Cave" caption={sceneCaption}>
					<DragonScene variant="red" defeated={dragonSlain} />
				</SceneFrame>
			{/snippet}

			{#snippet combatants()}
				{#if combat && inFight}
					<div class="flex items-baseline justify-between">
						<h3 class="font-display text-lg text-[var(--color-blood)]">The Red Dragon</h3>
						<span class="text-[var(--color-fg-muted)] text-xs">{combat.enemy.weapon}</span>
					</div>
					<HpBar
						current={combat.enemy.hp}
						max={combat.enemy.maxHp}
						label="The Red Dragon"
						variant="enemy"
					/>
					<HpBar current={player.hp} max={player.maxHp} label="You" variant="player" />
				{/if}
			{/snippet}

			{#snippet idle()}
				<div class="panel space-y-3" data-testid="dragon-foyer">
					<HpBar current={player.hp} max={player.maxHp} label="HP" variant="player" />
					<div class="text-[var(--color-fg-soft)] text-sm">
						Level <span class="font-mono">{player.level}</span> · Attack
						<span class="font-mono">{player.attack}</span>
						· Defense <span class="font-mono">{player.defense}</span>
					</div>
					{#if gate?.ok}
						<p class="text-[var(--color-blood)] text-sm">
							The cave mouth gapes before you. Today is the day.
						</p>
						<button
							class="btn btn-primary w-full"
							onclick={challenge}
							data-testid="challenge-dragon-btn"
						>
							Enter the cave
						</button>
					{:else if gate}
						<p class="text-[var(--color-fg-muted)] text-sm italic">{gateMessage(gate)}</p>
						<button class="btn w-full" disabled>Enter the cave</button>
					{/if}
					<a href="/town/" class="btn">Return to Town</a>
				</div>
			{/snippet}

			{#snippet actions()}
				{#if inFight}
					<div class="flex flex-wrap gap-2">
						<button
							class="btn btn-primary flex-1"
							onclick={attack}
							data-testid="dragon-attack-btn"
						>
							Attack
						</button>
						<button class="btn" disabled title="The dragon's tail blocks the only exit.">
							Run away
						</button>
					</div>
				{/if}
			{/snippet}

			{#snippet resolution()}
				{#if lastVictory}
					<div class="panel space-y-3" data-testid="dragon-victory-panel">
						<OutcomeArt
							id="outcome-red-dragon-victory"
							alt="The warrior stands atop the Red Dragon's hoard, sword lowered"
							loading="eager"
						/>
						<h3 class="font-display text-xl text-[var(--color-success)]">
							You have slain the Red Dragon!
						</h3>
						{#if lastVictory.flawless}
							<p class="text-[var(--color-gold)] text-sm font-bold">~~ Flawless Fight ~~</p>
						{/if}
						<ul class="text-[var(--color-fg-soft)] list-disc space-y-1 pl-5 text-sm">
							<li>+{lastVictory.charmDelta} charm</li>
							<li>You begin again with {lastVictory.goldRestart} gold</li>
							{#if lastVictory.gemBonus > 0}
								<li>+{lastVictory.gemBonus} gem{lastVictory.gemBonus === 1 ? '' : 's'}</li>
							{/if}
							<li>Dragon kills: {lastVictory.dragonKills}</li>
						</ul>
						<p class="text-[var(--color-fg-soft)] text-sm italic">
							You wake to the sound of the village. A new title precedes you.
						</p>
						<button class="btn btn-primary" onclick={leave}>Begin a new chapter</button>
					</div>
				{:else if lastDefeat}
					<div class="panel space-y-3" data-testid="dragon-defeat-panel">
						<OutcomeArt
							id="outcome-red-dragon-defeat"
							alt="The warrior fallen at the foot of the Red Dragon's hoard"
							loading="eager"
						/>
						<h3 class="font-display text-xl text-[var(--color-blood)]">
							The Red Dragon has slain you.
						</h3>
						<p class="text-[var(--color-fg-soft)] text-sm">
							Your bones now litter the cave entrance, just like the bones of those who came
							before.
						</p>
						{#if lastDefeat.goldLost > 0}
							<p class="text-[var(--color-blood)] text-sm">
								You lost {lastDefeat.goldLost} gold from your purse.
							</p>
						{/if}
						<button class="btn" onclick={leave}>Drift into the dark</button>
					</div>
				{/if}
			{/snippet}
		</FightLayout>
	{/if}
</section>
