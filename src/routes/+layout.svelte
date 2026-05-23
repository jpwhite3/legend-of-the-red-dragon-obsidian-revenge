<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import AppHeader from '$components/ui/AppHeader.svelte';
	import BottomNav from '$components/ui/BottomNav.svelte';
	import InstallPrompt from '$components/ui/InstallPrompt.svelte';
	import { settings } from '$game/stores/settings.svelte';
	import { page } from '$app/state';

	let { children } = $props();

	onMount(() => settings.hydrate());

	$effect(() => {
		if (!settings.audio) return;
		const path = page.url.pathname;
		void (async () => {
			const { audio } = await import('$lib/audio/audio');
			if (path.startsWith('/dragon')) await audio.playTrack('dragon');
			else if (path.startsWith('/forest') || path.startsWith('/cavern'))
				await audio.playTrack('forest');
			else await audio.playTrack('town');
		})();
	});
</script>

<svelte:head>
	<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
	<link rel="apple-touch-icon" href="/icon-192.svg" />
	<link rel="manifest" href="/manifest.webmanifest" />
	<meta name="theme-color" content="#1a0f08" />
	<meta name="apple-mobile-web-app-capable" content="yes" />
	<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
	<meta name="apple-mobile-web-app-title" content="LORD" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=IM+Fell+English:ital@0;1&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<a class="skip-link" href="#main-content">Skip to main content</a>

<div class="app-shell">
	<AppHeader />

	<main id="main-content" class="app-main" tabindex="-1">
		{@render children()}
	</main>

	<BottomNav />
	<InstallPrompt />
</div>
