<script lang="ts">
	import {
		BaraksHouseScene,
		MarriageNight,
		OutcomeArt,
		Portrait,
		SceneFrame
	} from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { isMatureUnlocked, settings } from '$game/stores/settings.svelte';
	import { onMount } from 'svelte';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;
	let lastVignette = $state<{ setup: string; close: string } | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const view = $derived(game.barakView());
	const matureUnlocked = $derived(isMatureUnlocked(gs ?? undefined, settings));
	const marriedToBarak = $derived(!!gs?.romance.married && gs.romance.spouse === 'barak');
	const alreadyConsummated = $derived(gs?.daily.laidToday.includes('barak') ?? false);
	const canConsummate = $derived(matureUnlocked && marriedToBarak && !alreadyConsummated);
	const barakStage = $derived<'visiting' | 'engaged' | 'wedded'>(
		view?.married ? 'wedded' : (view?.affection ?? 0) >= 15 ? 'engaged' : 'visiting'
	);
	const sceneCaption = $derived(
		barakStage === 'wedded'
			? 'The cards are away. Two cups, the hearth low and steady.'
			: barakStage === 'engaged'
				? 'A second cup poured. The deck waits, half-shuffled.'
				: 'A green-felt table, an open ring-box, a single deck dealt face-down.'
	);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
		if (flashLines.length > 24) flashLines.splice(0, flashLines.length - 24);
	}

	function visit(): void {
		flashLines = [];
		const r = game.visitBarak();
		if (!r.ok) {
			if (r.reason === 'visited-today')
				appendFlash([{ kind: 'system', text: 'You were here just last night.' }]);
			else if (r.reason === 'wrong-gender')
				appendFlash([{ kind: 'system', text: 'Barak does not entertain men.' }]);
			else if (r.reason === 'married-elsewhere')
				appendFlash([{ kind: 'system', text: 'Your husband would not like this.' }]);
			else appendFlash([{ kind: 'system', text: 'Not in this state.' }]);
			return;
		}
		appendFlash(r.events);
	}

	function play(): void {
		const r = game.playBarakCards();
		if (!r.ok) {
			if (r.reason === 'no-rounds-left')
				appendFlash([{ kind: 'system', text: 'You have played enough hands today.' }]);
			else if (r.reason === 'not-enough-gold')
				appendFlash([{ kind: 'system', text: "You can't cover the stake." }]);
			else if (r.reason === 'wrong-gender')
				appendFlash([{ kind: 'system', text: 'He does not deal you in.' }]);
			else if (r.reason === 'married-elsewhere')
				appendFlash([{ kind: 'system', text: 'Vows preclude this game.' }]);
			else appendFlash([{ kind: 'system', text: 'You cannot play in this state.' }]);
			return;
		}
		appendFlash(r.events);
	}

	function consummate(): void {
		flashLines = [];
		lastVignette = null;
		const r = game.consummateMarriage(matureUnlocked);
		if (!r.ok) {
			if (r.reason === 'already-used-today')
				appendFlash([{ kind: 'system', text: 'You have already spent the night with him today.' }]);
			else if (r.reason === 'consent-required')
				appendFlash([{ kind: 'system', text: 'Mature content is disabled in Settings.' }]);
			else if (r.reason === 'not-married')
				appendFlash([{ kind: 'system', text: 'A vow comes first.' }]);
			else appendFlash([{ kind: 'system', text: "You're in no shape for that." }]);
			return;
		}
		const setup = r.events[0]?.text ?? '';
		const close = r.events[1]?.text ?? '';
		lastVignette = { setup, close };
		appendFlash(r.events.slice(2));
	}

	function propose(): void {
		flashLines = [];
		const r = game.proposeToBarak();
		if (!r.ok) {
			if (r.reason === 'wrong-gender')
				appendFlash([{ kind: 'system', text: 'He raises an eyebrow at you, gently.' }]);
			else if (r.reason === 'already-married')
				appendFlash([{ kind: 'system', text: 'You already have a spouse.' }]);
			else if (r.reason === 'not-enough-affection')
				appendFlash([
					{ kind: 'system', text: `He is not ready — ${r.needAffection} affection required.` }
				]);
			else
				appendFlash([
					{ kind: 'system', text: `You are not ready — ${r.needCharm} charm required.` }
				]);
			return;
		}
		appendFlash([{ kind: 'reward', text: 'You ask. He says aye. The rogue is yours.' }]);
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Behind the smithy
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">Barak's House</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Crooked door, crooked smile, the sound of cards being shuffled.
		</p>
	</header>

	<SceneFrame title="Barak's Parlor" caption={sceneCaption}>
		<BaraksHouseScene stage={barakStage} />
	</SceneFrame>

	<div class="panel flex items-center gap-4">
		<div class="h-24 w-24 shrink-0">
			<Portrait who="Barak" />
		</div>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Barak deals a card flat, glances up, and waits to see what you'll do.
		</p>
	</div>

	{#if !gs || !view}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else if !view.available}
		<div class="panel">
			{#if view.reason === 'wrong-gender'}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					Barak grins, claps your shoulder, and points you back to the road. He keeps his door for
					women.
				</p>
			{:else if view.reason === 'married-elsewhere'}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					He sighs theatrically and shakes his head. "Tied at the wrist already, are we?"
				</p>
			{/if}
		</div>
	{:else}
		{#if view.married}
			<OutcomeArt
				id="outcome-marriage-barak"
				alt="The warrior and Barak across an altar at midnight"
			/>
		{/if}
		<div class="panel space-y-2" data-testid="barak-status">
			<dl class="grid grid-cols-2 gap-y-1 text-sm">
				<dt class="text-[var(--color-fg-muted)]">Affection</dt>
				<dd class="font-mono text-right text-[var(--color-gold)]" data-testid="barak-affection">
					{view.affection} / {view.affectionTarget}
				</dd>
				<dt class="text-[var(--color-fg-muted)]">Charm</dt>
				<dd class="font-mono text-right">{view.charm} / {view.charmTarget}</dd>
				<dt class="text-[var(--color-fg-muted)]">Gold</dt>
				<dd class="font-mono text-right">{view.gold}</dd>
				<dt class="text-[var(--color-fg-muted)]">Luck</dt>
				<dd class="font-mono text-right">{view.luck}</dd>
				<dt class="text-[var(--color-fg-muted)]">Status</dt>
				<dd class="text-right text-sm">{view.married ? 'Married to Barak' : 'Suitor'}</dd>
			</dl>
		</div>

		<div class="panel space-y-2">
			<h3 class="font-display text-lg">Today</h3>
			<button
				class="btn btn-primary w-full"
				onclick={visit}
				disabled={view.visitedToday}
				data-testid="barak-visit-btn"
			>
				{view.visitedToday ? 'Already visited today' : 'Visit Barak'}
			</button>
		</div>

		<div class="panel space-y-2">
			<h3 class="font-display text-lg">Cards</h3>
			<p class="text-[var(--color-fg-muted)] text-xs italic">
				Stake {view.stake} gold. {view.cardRoundsRemaining} rounds remaining today. Charm shifts the odds
				in your favour.
			</p>
			<button
				class="btn w-full"
				onclick={play}
				disabled={view.cardRoundsRemaining === 0 || view.gold < view.stake}
				data-testid="barak-play-btn"
			>
				{view.cardRoundsRemaining === 0 ? 'Out of rounds' : 'Cut for high card'}
			</button>
		</div>

		{#if !view.married}
			<div class="panel space-y-2">
				<h3 class="font-display text-lg">Marry him</h3>
				<p class="text-[var(--color-fg-muted)] text-xs italic">
					Requires {view.affectionTarget} affection and {view.charmTarget} charm.
				</p>
				<button
					class="btn btn-primary w-full"
					onclick={propose}
					disabled={view.affection < view.affectionTarget || view.charm < view.charmTarget}
					data-testid="barak-propose-btn">Propose marriage</button
				>
			</div>
		{:else if matureUnlocked}
			<div class="panel space-y-2" data-testid="barak-marriage-night-panel">
				<h3 class="font-display text-lg">Spend the night together</h3>
				<p class="text-[var(--color-fg-muted)] text-xs italic">
					+2 charm, full HP, and one extra forest turn tomorrow. Once per day.
				</p>
				<button
					class="btn btn-primary w-full"
					onclick={consummate}
					disabled={!canConsummate}
					data-testid="barak-consummate-btn"
				>
					{alreadyConsummated ? 'Already, today' : 'Stay the night'}
				</button>
			</div>
		{/if}

		{#if lastVignette}
			<MarriageNight spouse="barak" setup={lastVignette.setup} close={lastVignette.close} />
		{/if}

		{#if flashLines.length > 0}
			<div class="panel-inset font-mono text-xs leading-relaxed" role="log" aria-live="polite">
				{#each flashLines as line (line.id)}
					<div
						class:text-[var(--color-success)]={line.kind === 'reward'}
						class:text-[var(--color-blood)]={line.kind === 'danger' || line.kind === 'damage'}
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
