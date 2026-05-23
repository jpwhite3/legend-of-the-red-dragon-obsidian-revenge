<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { SceneFrame, TitleScene } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { listSlots } from '$game/save';
	import { settings } from '$game/stores/settings.svelte';
	import { version as appVersion } from '$app/environment';
	import pkg from '../../package.json';

	let occupiedCount = $state(0);
	let checking = $state(true);
	let resumeReady = $state(false);

	// `$app/environment#version` is the SvelteKit build hash (used for
	// HMR/PWA invalidation), not the package version. Pull the human
	// version straight from package.json so it doesn't drift.
	const displayVersion = pkg.version || appVersion;

	onMount(async () => {
		settings.hydrate();
		try {
			const slots = await listSlots();
			occupiedCount = slots.filter((s) => s.exists).length;
			if (!game.hasWarrior && occupiedCount > 0) {
				resumeReady = await game.resumeLastPlayed();
			} else {
				resumeReady = game.hasWarrior;
			}
		} finally {
			checking = false;
		}
	});

	async function continueGame() {
		// If we have a hydrated warrior, go straight to town. Otherwise (no
		// active slot but other occupied slots exist), drop the player on the
		// load screen so they can pick which warrior to resume.
		if (resumeReady) {
			await goto('/town/');
		} else {
			await goto('/load/');
		}
	}
</script>

<section class="mx-auto max-w-xl space-y-6 py-8 text-center">
	<div class="space-y-2">
		<p class="font-display text-xs tracking-[0.4em] text-[var(--color-fg-muted)] uppercase">
			In the kingdom of
		</p>
		<h1 class="font-display text-4xl text-[var(--color-gold)] sm:text-5xl">
			Legend of the Red Dragon
		</h1>
		<p class="font-display text-sm tracking-widest text-[var(--color-fg-soft)]">
			and the Mate's Revenge
		</p>
	</div>

	<SceneFrame ratio="16/9">
		<TitleScene />
	</SceneFrame>

	<div class="panel mx-auto max-w-md space-y-2 text-left">
		<p class="text-[var(--color-fg-soft)]">
			A red dragon ravages the countryside. The villagers' eyes follow you as you stride through the
			gates&mdash; sword on hip, ambition in your heart, but only fifty gold pieces in your purse.
		</p>
		<p class="text-[var(--color-fg-muted)] text-sm italic">
			You have come to slay a dragon. You will leave with a tale, or not at all.
		</p>
	</div>

	<div class="flex flex-col gap-3">
		<a class="btn btn-primary" href="/load/">
			{occupiedCount > 0 ? 'Choose a Warrior' : 'Begin a New Warrior'}
		</a>
		{#if !checking && occupiedCount > 0}
			<button class="btn" onclick={continueGame}>
				{resumeReady ? 'Continue Last Played' : 'Continue'}
			</button>
		{/if}
		<a class="btn btn-ghost text-sm" href="/settings/">Preferences</a>
	</div>

	<p class="text-[var(--color-fg-muted)] text-xs">
		v{displayVersion} &mdash; Mobile-first PWA &mdash; Plays in any modern browser
	</p>
</section>
