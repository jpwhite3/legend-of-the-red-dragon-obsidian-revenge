<script lang="ts">
	import {
		MarriageNight,
		OutcomeArt,
		Portrait,
		SceneFrame,
		VioletsCottageScene
	} from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { isMatureUnlocked, settings } from '$game/stores/settings.svelte';
	import { VIOLET_GIFTS, type VioletGiftId } from '$game/engine/igm-violet';
	import { onMount } from 'svelte';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;
	let lastVignette = $state<{ setup: string; close: string } | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const view = $derived(game.violetView());
	const matureUnlocked = $derived(isMatureUnlocked(gs ?? undefined, settings));
	const marriedToViolet = $derived(!!gs?.romance.married && gs.romance.spouse === 'violet');
	const alreadyConsummated = $derived(gs?.daily.laidToday.includes('violet') ?? false);
	const canConsummate = $derived(matureUnlocked && marriedToViolet && !alreadyConsummated);
	// Map the romance arc onto the four cottage variants. Stage thresholds are
	// loose on purpose so the art changes a few times before vows are spoken.
	const cottageStage = $derived<'curious' | 'courting' | 'engaged' | 'wedded'>(
		view?.married
			? 'wedded'
			: (view?.affection ?? 0) >= 15
				? 'engaged'
				: (view?.affection ?? 0) >= 5
					? 'courting'
					: 'curious'
	);
	const sceneCaption = $derived(
		cottageStage === 'wedded'
			? 'Lanterns wreathed at the door. Smoke from the hearth, slow and sure.'
			: cottageStage === 'engaged'
				? 'Every window candle-lit; she has been waiting for the sound of your boots.'
				: cottageStage === 'courting'
					? 'Smoke curls warm from the chimney; the porch lantern is freshly trimmed.'
					: 'Lantern-light through diamond-paned windows; smoke curling from the chimney.'
	);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
	}

	function visit(): void {
		flashLines = [];
		const r = game.visitViolet();
		if (!r.ok) {
			if (r.reason === 'visited-today')
				appendFlash([
					{ kind: 'system', text: 'You have already spent the afternoon with her today.' }
				]);
			else if (r.reason === 'wrong-gender')
				appendFlash([{ kind: 'system', text: 'Violet does not entertain women.' }]);
			else if (r.reason === 'married-elsewhere')
				appendFlash([{ kind: 'system', text: 'Your wife would have words.' }]);
			else appendFlash([{ kind: 'system', text: "You're in no shape for company." }]);
			return;
		}
		appendFlash(r.events);
	}

	function gift(id: VioletGiftId): void {
		flashLines = [];
		const r = game.giveVioletGift(id);
		if (!r.ok) {
			if (r.reason === 'gifted-today')
				appendFlash([{ kind: 'system', text: 'You have already given her a gift today.' }]);
			else if (r.reason === 'not-enough-gold')
				appendFlash([{ kind: 'system', text: "You can't afford it." }]);
			else if (r.reason === 'wrong-gender')
				appendFlash([{ kind: 'system', text: 'She is not your sort of friend.' }]);
			else if (r.reason === 'married-elsewhere')
				appendFlash([{ kind: 'system', text: 'You are spoken for.' }]);
			else appendFlash([{ kind: 'system', text: 'That is not on offer.' }]);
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
				appendFlash([{ kind: 'system', text: 'You have already spent the night together today.' }]);
			else if (r.reason === 'consent-required')
				appendFlash([{ kind: 'system', text: 'Mature content is disabled in Settings.' }]);
			else if (r.reason === 'not-married')
				appendFlash([{ kind: 'system', text: 'A vow comes first.' }]);
			else appendFlash([{ kind: 'system', text: "You're in no shape for that." }]);
			return;
		}
		// Pull the prose out of the structured events for the vignette.
		const setup = r.events[0]?.text ?? '';
		const close = r.events[1]?.text ?? '';
		lastVignette = { setup, close };
		// Push reward summary to the log only — the vignette renders the prose itself.
		appendFlash(r.events.slice(2));
	}

	function propose(): void {
		flashLines = [];
		const r = game.proposeToViolet();
		if (!r.ok) {
			if (r.reason === 'wrong-gender')
				appendFlash([{ kind: 'system', text: 'She tilts her head and laughs gently.' }]);
			else if (r.reason === 'already-married')
				appendFlash([{ kind: 'system', text: 'You already have a spouse.' }]);
			else if (r.reason === 'not-enough-affection')
				appendFlash([
					{
						kind: 'system',
						text: `She is not ready — ${r.needAffection} affection required.`
					}
				]);
			else
				appendFlash([
					{
						kind: 'system',
						text: `You are not ready — ${r.needCharm} charm required.`
					}
				]);
			return;
		}
		appendFlash([{ kind: 'reward', text: 'You ask. She says yes. The cottage is your home now.' }]);
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Edge of town
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">Violet's Cottage</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Honeysuckle on the porch, a kettle always on, and the fastest healing in the kingdom.
		</p>
	</header>

	<SceneFrame title="Violet's Cottage" caption={sceneCaption}>
		<VioletsCottageScene stage={cottageStage} />
	</SceneFrame>

	<div class="panel flex items-center gap-4">
		<div class="h-24 w-24 shrink-0">
			<Portrait who="Violet" />
		</div>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Violet looks up from her stitching. Her smile is bright as a coin in firelight.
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
					Violet smiles politely and points you back to the road. Her cottage is for men.
				</p>
			{:else if view.reason === 'married-elsewhere'}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					You've made vows elsewhere. The cottage door does not open for you.
				</p>
			{/if}
		</div>
	{:else}
		{#if view.married}
			<OutcomeArt
				id="outcome-marriage-violet"
				alt="The warrior and Violet on the cottage porch at golden hour"
			/>
		{/if}
		<div class="panel space-y-2" data-testid="violet-status">
			<dl class="grid grid-cols-2 gap-y-1 text-sm">
				<dt class="text-[var(--color-fg-muted)]">Affection</dt>
				<dd class="font-mono text-right text-[var(--color-gold)]" data-testid="violet-affection">
					{view.affection} / {view.affectionTarget}
				</dd>
				<dt class="text-[var(--color-fg-muted)]">Charm</dt>
				<dd class="font-mono text-right">{view.charm} / {view.charmTarget}</dd>
				<dt class="text-[var(--color-fg-muted)]">Gold</dt>
				<dd class="font-mono text-right">{view.gold}</dd>
				<dt class="text-[var(--color-fg-muted)]">Status</dt>
				<dd class="text-right text-sm">
					{view.married ? 'Married to Violet' : 'Suitor'}
				</dd>
			</dl>
		</div>

		<div class="panel space-y-2">
			<h3 class="font-display text-lg">Today</h3>
			<button
				class="btn btn-primary w-full"
				onclick={visit}
				disabled={view.visitedToday}
				data-testid="violet-visit-btn"
			>
				{view.visitedToday ? 'Already visited today' : 'Visit Violet'}
			</button>
		</div>

		<div class="panel space-y-2">
			<h3 class="font-display text-lg">Bring a gift</h3>
			<p class="text-[var(--color-fg-muted)] text-xs italic">
				One gift per day. Cost is paid in gold; affection grows with the gift's worth.
			</p>
			{#each VIOLET_GIFTS as g}
				<button
					class="btn w-full justify-between"
					onclick={() => gift(g.id)}
					disabled={view.giftedToday || view.gold < g.cost}
					data-testid="violet-gift-{g.id}"
				>
					<span>{g.label}</span>
					<span class="font-mono text-xs">{g.cost}g · +{g.affection} affection</span>
				</button>
			{/each}
		</div>

		{#if !view.married}
			<div class="panel space-y-2">
				<h3 class="font-display text-lg">Marry her</h3>
				<p class="text-[var(--color-fg-muted)] text-xs italic">
					Requires {view.affectionTarget} affection and {view.charmTarget} charm.
				</p>
				<button
					class="btn btn-primary w-full"
					onclick={propose}
					disabled={view.affection < view.affectionTarget || view.charm < view.charmTarget}
					data-testid="violet-propose-btn">Propose marriage</button
				>
			</div>
		{:else if matureUnlocked}
			<div class="panel space-y-2" data-testid="violet-marriage-night-panel">
				<h3 class="font-display text-lg">Spend the night together</h3>
				<p class="text-[var(--color-fg-muted)] text-xs italic">
					+2 charm, full HP, and one extra forest turn tomorrow. Once per day.
				</p>
				<button
					class="btn btn-primary w-full"
					onclick={consummate}
					disabled={!canConsummate}
					data-testid="violet-consummate-btn"
				>
					{alreadyConsummated ? 'Already, today' : 'Stay the night'}
				</button>
			</div>
		{/if}

		{#if lastVignette}
			<MarriageNight spouse="violet" setup={lastVignette.setup} close={lastVignette.close} />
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
