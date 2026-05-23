<script lang="ts">
	import { onMount } from 'svelte';

	type BeforeInstallPromptEvent = Event & {
		prompt: () => Promise<void>;
		userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
	};

	const STORAGE_KEY = 'lord:install-dismissed';

	let deferred = $state<BeforeInstallPromptEvent | null>(null);
	let visible = $state(false);

	onMount(() => {
		const dismissed = (() => {
			try {
				return localStorage.getItem(STORAGE_KEY) === 'true';
			} catch {
				return true;
			}
		})();
		if (dismissed) return;

		const handler = (event: Event) => {
			event.preventDefault();
			deferred = event as BeforeInstallPromptEvent;
			visible = true;
		};
		window.addEventListener('beforeinstallprompt', handler);
		return () => window.removeEventListener('beforeinstallprompt', handler);
	});

	function dismiss() {
		visible = false;
		try {
			localStorage.setItem(STORAGE_KEY, 'true');
		} catch {
			// ignore
		}
	}

	async function install() {
		if (!deferred) {
			dismiss();
			return;
		}
		await deferred.prompt();
		const choice = await deferred.userChoice;
		if (choice.outcome === 'accepted' || choice.outcome === 'dismissed') {
			dismiss();
		}
	}
</script>

{#if visible}
	<div
		class="install-prompt fixed inset-x-0 bottom-20 z-40 mx-auto max-w-md rounded-md border border-[var(--color-border)] bg-[var(--color-bg-raised)] p-3 shadow-lg"
		role="region"
		aria-label="Install app"
	>
		<div class="flex items-center gap-3">
			<div class="font-display text-sm text-[var(--color-gold)]">Install LORD</div>
			<p class="flex-1 text-xs text-[var(--color-fg-soft)]">
				Add the game to your home screen for offline play.
			</p>
		</div>
		<div class="mt-2 flex justify-end gap-2">
			<button class="btn btn-ghost text-xs" type="button" onclick={dismiss}>Not now</button>
			<button class="btn btn-primary text-xs" type="button" onclick={install}>Install</button>
		</div>
	</div>
{/if}
