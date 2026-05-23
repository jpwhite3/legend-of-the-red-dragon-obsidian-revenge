<script lang="ts">
	import { CavernWomenScene, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { isMatureUnlocked, settings } from '$game/stores/settings.svelte';
	import { CAVERN_WOMEN_DAILY_CAP } from '$game/engine/igm-cavern-women';
	import { onMount } from 'svelte';

	type FlashLine = { id: number; kind: string; text: string };

	let flashLines = $state<FlashLine[]>([]);
	let flashKey = 0;

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const gs = $derived(game.state);
	const matureUnlocked = $derived(isMatureUnlocked(gs ?? undefined, settings));
	const gate = $derived(matureUnlocked ? game.cavernWomenGate(true) : null);

	function appendFlash(events: { kind: string; text: string }[]): void {
		for (const ev of events) flashLines.push({ id: ++flashKey, kind: ev.kind, text: ev.text });
		if (flashLines.length > 24) flashLines.splice(0, flashLines.length - 24);
	}

	function visit(): void {
		flashLines = [];
		const r = game.visitCavernWomen(matureUnlocked);
		if (!r.ok) {
			appendFlash([{ kind: 'system', text: gateMessage(r.reason) }]);
			return;
		}
		appendFlash(r.events);
	}

	function gateMessage(reason: string): string {
		switch (reason) {
			case 'consent-required':
				return 'This passage is sealed unless mature content is enabled for this warrior.';
			case 'dead':
				return 'You cannot return until you live again.';
			case 'in-combat':
				return 'You are already engaged elsewhere.';
			case 'too-low-level':
				return 'The way is too dark for one so green. Return at level 5.';
			case 'no-cavern-turns':
				return 'You are too spent to descend further today.';
			case 'daily-cap':
				return 'They have given all the welcome they will give today.';
			default:
				return 'The passage is closed.';
		}
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			A warm side passage
		</p>
		<h2 class="font-display text-2xl text-[var(--color-accent)]">The Cavern Women</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Lantern-light, quiet laughter, and the smell of resin and red wine.
		</p>
	</header>

	<SceneFrame
		title="The Inner Hall"
		caption="A chamber lit by braziers and curtains the colour of embers."
	>
		<CavernWomenScene />
	</SceneFrame>

	{#if !gs}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else if !matureUnlocked}
		<div class="panel space-y-2" data-testid="cavern-women-locked">
			<p class="text-[var(--color-fg-soft)] text-sm">
				A heavy curtain blocks the side passage. You feel that you are not welcome here.
			</p>
			{#if !gs.meta.adultConsent}
				<p class="text-[var(--color-fg-muted)] text-xs italic">
					This area is gated to warriors who enabled mature content at character creation.
				</p>
			{:else}
				<p class="text-[var(--color-fg-muted)] text-xs italic">
					Mature content is disabled in <a href="/settings/" class="underline">Settings</a>.
				</p>
			{/if}
			<a class="btn" href="/cavern/">Back to the Cavern</a>
		</div>
	{:else}
		<div class="panel space-y-3">
			<p class="text-[var(--color-fg-soft)] text-sm">
				A visit costs one cavern turn. You will leave a little dazed, a little restored, and
				a little more notorious. Up to {CAVERN_WOMEN_DAILY_CAP} visits a day.
			</p>
			<button
				class="btn btn-primary w-full"
				onclick={visit}
				disabled={gate !== null && !gate.ok}
				data-testid="cavern-women-visit-btn"
			>
				{gate?.ok ? 'Spend an hour here' : 'Not now'}
			</button>
			{#if gate && !gate.ok}
				<p class="text-[var(--color-fg-muted)] text-sm italic">{gateMessage(gate.reason)}</p>
			{/if}
			<div class="text-[var(--color-fg-muted)] flex items-center justify-between text-xs">
				<span>
					Visits today: <span class="font-mono">{gs.igm.cavernWomen.visitsToday}</span> /
					{CAVERN_WOMEN_DAILY_CAP}
				</span>
				<span>
					Cavern turns left: <span class="font-mono">{game.cavernFightsRemaining()}</span>
				</span>
			</div>
		</div>

		{#if flashLines.length > 0}
			<div
				class="panel-inset font-mono text-xs leading-relaxed"
				role="log"
				aria-live="polite"
				data-testid="cavern-women-log"
			>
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

		{#if gs.romance.stds.length > 0}
			<div class="panel-inset border-[var(--color-blood)] space-y-1">
				<p class="text-[var(--color-blood)] text-xs">
					You currently carry: {gs.romance.stds.join(', ')}.
					<a href="/town/healer/" class="underline">The healer can cure it.</a>
				</p>
			</div>
		{/if}
	{/if}

	<a href="/cavern/" class="btn">Back to the Cavern</a>
</section>
