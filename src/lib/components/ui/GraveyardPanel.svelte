<script lang="ts">
	import { game } from '$game/stores/game.svelte';
	import { goto } from '$app/navigation';

	type Props = {
		/**
		 * Optional click handler. Defaults to advancing the day and routing
		 * back to the forest so the player isn't stranded on a dead-screen.
		 */
		onrest?: () => void | Promise<void>;
		/** Optional CTA label override. */
		label?: string;
	};

	let { onrest, label = 'Sleep until dawn' }: Props = $props();

	async function defaultRest(): Promise<void> {
		game.advanceDay();
		await goto('/forest/');
	}

	async function handleClick(): Promise<void> {
		if (onrest) await onrest();
		else await defaultRest();
	}
</script>

<div class="panel space-y-3 border-[var(--color-blood)]" data-testid="graveyard-panel">
	<h3 class="font-display text-lg text-[var(--color-blood)]">You are dead.</h3>
	<p class="text-[var(--color-fg-soft)] text-sm">
		Mortimer the gravedigger has prepared a fresh plot. Rest until tomorrow to return to the
		living.
	</p>
	<button
		class="btn btn-primary w-full"
		type="button"
		onclick={handleClick}
		data-testid="rest-btn"
	>
		{label}
	</button>
</div>
