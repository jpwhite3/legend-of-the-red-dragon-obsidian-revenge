<script lang="ts">
	import HpBar from '$components/ui/HpBar.svelte';
	import GraveyardPanel from '$components/ui/GraveyardPanel.svelte';
	import FightLayout from '$components/ui/FightLayout.svelte';
	import { DragonScene, OutcomeArt, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import type { EndingId } from '$game/engine/quest';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;
	let lastVictory = $state<{ flawless: boolean; charmDelta: number; endingId: EndingId } | null>(
		null
	);
	let lastDefeat = $state<{ goldLost: number } | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const player = $derived(gs?.player ?? null);
	const combat = $derived(gs?.world.combat ?? null);
	const inFight = $derived(
		combat !== null && combat.context === 'obsidian' && combat.resolved === null
	);
	const showResolution = $derived(
		combat !== null && combat.context === 'obsidian' && combat.resolved !== null
	);
	const gate = $derived(game.obsidianGate());
	const obsidianDone = $derived(gs?.quest.obsidianDefeated ?? false);
	const mode = $derived<'idle' | 'fight' | 'resolution'>(
		inFight ? 'fight' : showResolution ? 'resolution' : 'idle'
	);
	const sceneCaption = $derived(
		obsidianDone
			? 'The wind alone keeps the cliff now. Her revenge is ended.'
			: 'The cliffs are quiet. Far too quiet.'
	);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
		if (flashLines.length > 60) flashLines.splice(0, flashLines.length - 60);
	}

	function challenge(): void {
		flashLines = [];
		lastVictory = null;
		lastDefeat = null;
		const r = game.challengeObsidian();
		if (!r.ok) {
			appendFlash([{ kind: 'system', text: gateMessage(r.gate) }]);
			return;
		}
		appendFlash([
			{
				kind: 'flavor',
				text: 'You climb the cliff path. The wind is salt and old grief.'
			},
			{
				kind: 'danger',
				text: 'The Obsidian Dragon turns toward you. She knows your name.'
			}
		]);
	}

	function attack(): void {
		if (!inFight) return;
		const round = game.attack();
		appendFlash(round.events);
		if (round.resolved === 'victory' && round.obsidianVictory) {
			lastVictory = {
				flawless: round.obsidianVictory.flawless,
				charmDelta: round.obsidianVictory.charmDelta,
				endingId: round.obsidianVictory.endingId
			};
		} else if (round.resolved === 'defeat' && round.obsidianDefeat) {
			lastDefeat = round.obsidianDefeat;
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

	function gateMessage(g: NonNullable<ReturnType<typeof game.obsidianGate>>): string {
		if (g.ok) return '';
		switch (g.reason) {
			case 'red-dragon-required':
				return 'The path to the cliff is shrouded. You must end the Red Dragon first.';
			case 'plot-incomplete':
				return 'You feel the cliff calling, but you are not yet ready to face her.';
			case 'used-today':
				return 'The cliff is silent today. You have already faced her.';
			case 'in-combat':
				return 'You are already engaged.';
			case 'dead':
				return 'A new dawn must come first.';
			case 'already-won':
				return 'Her revenge is already ended. The cliff is silent.';
		}
	}

	function endingText(id: EndingId): string {
		switch (id) {
			case 'married':
				return "You walk back to your spouse, the Old King's Blade still warm in your hand. They do not ask what you saw on the cliff.";
			case 'high-charm':
				return 'The town meets you at the gates with lanterns. They have already begun composing your song. You carry it the rest of your days.';
			case 'death-knight':
				return 'You drive the blade into the cliff and leave it there. A black-iron grave for a black-glass dragon. The order will know what you did.';
			case 'mystical':
				return 'You speak her name back to the wind, gently, the way a mother quiets a child. The cliff hums in answer. Some sorrow you let stay.';
			case 'thieving':
				return 'You take one obsidian fang as a trophy and slip out before the smith asks for the blade back. Some things are owed and some are taken.';
			default:
				return 'You walk back down the cliff path with no song and no trophy. There was a wrong, and now it is undone, and that is enough.';
		}
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Above the sea
		</p>
		<h2 class="font-display text-2xl text-[var(--color-blood)]">The Obsidian Dragon</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Black-glass scales over a heart that still mourns. She is waiting.
		</p>
	</header>

	{#if !player || !gs}
		<SceneFrame title="The Mate's Lair" caption={sceneCaption}>
			<DragonScene variant="obsidian" defeated={obsidianDone} />
		</SceneFrame>
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else if !player.alive}
		<SceneFrame title="The Mate's Lair" caption={sceneCaption}>
			<DragonScene variant="obsidian" defeated={obsidianDone} />
		</SceneFrame>
		<GraveyardPanel />
	{:else}
		<FightLayout {mode} lines={flashLines} logTestid="obsidian-log">
			{#snippet scene()}
				<SceneFrame title="The Mate's Lair" caption={sceneCaption}>
					<DragonScene variant="obsidian" defeated={obsidianDone} />
				</SceneFrame>
			{/snippet}

			{#snippet combatants()}
				{#if combat && inFight}
					<div class="flex items-baseline justify-between">
						<h3 class="font-display text-lg text-[var(--color-blood)]">
							{combat.enemy.name}
						</h3>
						<span class="text-[var(--color-fg-muted)] text-xs">{combat.enemy.weapon}</span>
					</div>
					<HpBar
						current={combat.enemy.hp}
						max={combat.enemy.maxHp}
						label={combat.enemy.name}
						variant="enemy"
					/>
					<HpBar current={player.hp} max={player.maxHp} label="You" variant="player" />
				{/if}
			{/snippet}

			{#snippet idle()}
				<div class="panel space-y-3" data-testid="obsidian-foyer">
					<HpBar current={player.hp} max={player.maxHp} label="HP" variant="player" />
					<div class="text-[var(--color-fg-soft)] text-sm">
						Level <span class="font-mono">{player.level}</span> · Attack
						<span class="font-mono">{player.attack}</span>
						· Defense <span class="font-mono">{player.defense}</span>
					</div>
					{#if obsidianDone}
						<p class="text-[var(--color-success)] text-sm">
							Her revenge is already ended. The cliff is silent.
						</p>
					{:else if gate?.ok}
						<p class="text-[var(--color-blood)] text-sm">
							The cliff path opens before you. Today is the day.
						</p>
						<button
							class="btn btn-primary w-full"
							onclick={challenge}
							data-testid="challenge-obsidian-btn"
						>
							Climb the cliff path
						</button>
					{:else if gate}
						<p class="text-[var(--color-fg-muted)] text-sm italic">{gateMessage(gate)}</p>
						<button class="btn w-full" disabled>Climb the cliff path</button>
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
							data-testid="obsidian-attack-btn"
						>
							Attack
						</button>
						<button class="btn" disabled title="Her wing snaps across the cave mouth.">
							Run away
						</button>
					</div>
				{/if}
			{/snippet}

			{#snippet resolution()}
				{#if lastVictory}
					<div class="panel space-y-3" data-testid="obsidian-victory-panel">
						<OutcomeArt
							id={lastVictory.endingId === 'mystical'
								? 'outcome-obsidian-victory-mercy'
								: 'outcome-obsidian-victory-warrior'}
							alt="The warrior on the black sea-cliff at the moment the Obsidian Dragon falls"
							loading="eager"
						/>
						<h3 class="font-display text-xl text-[var(--color-success)]">
							You have slain the Obsidian Dragon!
						</h3>
						{#if lastVictory.flawless}
							<p class="text-[var(--color-gold)] text-sm font-bold">~~ Flawless Fight ~~</p>
						{/if}
						<ul class="text-[var(--color-fg-soft)] list-disc space-y-1 pl-5 text-sm">
							<li>+{lastVictory.charmDelta} charm</li>
							<li>The mate's revenge ends.</li>
						</ul>
						<p class="text-[var(--color-fg-soft)] text-sm italic" data-testid="obsidian-ending">
							{endingText(lastVictory.endingId)}
						</p>
						<button class="btn btn-primary" onclick={leave}>Walk back to town</button>
					</div>
				{:else if lastDefeat}
					<div class="panel space-y-2" data-testid="obsidian-defeat-panel">
						<h3 class="font-display text-xl text-[var(--color-blood)]">
							The Obsidian Dragon has slain you.
						</h3>
						<p class="text-[var(--color-fg-soft)] text-sm">
							Her tail breaks the sky in half. The last thing you see is your reflection in
							obsidian.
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
