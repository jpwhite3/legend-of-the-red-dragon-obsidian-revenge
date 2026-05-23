<script lang="ts">
	import { page } from '$app/state';
	import { game } from '$game/stores/game.svelte';

	// Titles must mirror each page's <h2> so the sticky header doesn't
	// announce a different name than the body — that drift is what made
	// the audit flag this file.
	const titleByRoute: Record<string, string> = {
		'/': 'Legend of the Red Dragon',
		'/town': 'The Town of Tradeway',
		'/town/inn': 'The Slumbering Hare Inn',
		'/town/bank': 'The Tradeway Bank',
		'/town/healer': 'The Healer\u2019s Hut',
		'/town/weapons': 'MightyE\u2019s Weapons',
		'/town/armor': 'Ye Olde Armoury',
		'/town/training': 'The Training Grounds',
		'/town/violets-cottage': 'Violet\u2019s Cottage',
		'/town/baraks-house': 'Barak\u2019s House',
		'/town/pawn-shop': 'The Pawn Shop',
		'/town/gypsy': 'The Gypsy Seer\u2019s Tent',
		'/town/smith': 'The Heartforge',
		'/forest': 'The Whispering Woods',
		'/forest/outhouse': 'The Forest Outhouse',
		'/cavern': 'The LORD Cavern',
		'/cavern/old-magician': 'The Old Magician',
		'/cavern/waterfall': 'The Underground Waterfall',
		'/cavern/diamond-mine': 'The Diamond Mine',
		'/dragon': 'The Red Dragon',
		'/dragon/obsidian': 'The Obsidian Dragon',
		'/news': 'Daily News',
		'/hall-of-fame': 'Hall of Fame',
		'/load': 'Choose a Warrior',
		'/stats': 'Warrior Stats',
		'/settings': 'Preferences',
		'/create': 'A New Warrior'
	};

	const pathKey = $derived(page.url.pathname.replace(/\/$/, '') || '/');
	const baseTitle = $derived(titleByRoute[pathKey] ?? 'LORD');
	// The quest page header re-titles itself based on Red Dragon progress.
	// Mirror that here so the sticky bar doesn't spoil it.
	const title = $derived(
		pathKey === '/quest'
			? game.state?.quest.redDragonDefeated
				? "The Mate's Revenge"
				: 'Songs and Stories'
			: baseTitle
	);
</script>

<header
	class="app-header sticky top-0 z-30 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg)_88%,transparent)] backdrop-blur"
>
	<div class="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4">
		<a
			href="/"
			class="font-display text-base text-[var(--color-gold)] hover:text-[var(--color-fg)]"
			aria-label="Home"
		>
			<span aria-hidden="true">☠</span>
			LORD
		</a>
		<h1 class="font-display flex-1 truncate text-center text-base sm:text-lg">{title}</h1>
		<a href="/settings/" class="btn btn-ghost h-10 min-h-10 px-2 text-sm" aria-label="Settings">
			⚙
		</a>
	</div>
</header>
