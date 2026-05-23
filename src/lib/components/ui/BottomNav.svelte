<script lang="ts">
	import { page } from '$app/state';
	import { game } from '$game/stores/game.svelte';
	import { CAVERN_LEVEL_GATE } from '$game/constants';

	type IconId = 'town' | 'forest' | 'cavern' | 'stats';

	type NavItem = {
		href: string;
		label: string;
		icon: IconId;
		match: (path: string) => boolean;
		/** Falsey hides the tab entirely. Defaults to true. */
		visible?: boolean;
	};

	const path = $derived(page.url.pathname);
	const playerLevel = $derived(game.state?.player.level ?? 0);
	const cavernUnlocked = $derived(playerLevel >= CAVERN_LEVEL_GATE);
	// Once the player is on a cavern URL we keep the tab in the strip even if
	// the level gate would otherwise hide it — losing the tab mid-flow would
	// strand a level-1 player on a sub-page they reached via direct URL.
	const onCavernRoute = $derived(path.startsWith('/cavern'));

	// Trailing slashes match the rest of the route table and dodge the 308
	// redirect SvelteKit emits when the link is missing it.
	const items = $derived<NavItem[]>([
		{ href: '/town/', label: 'Town', icon: 'town', match: (p) => p.startsWith('/town') },
		{ href: '/forest/', label: 'Forest', icon: 'forest', match: (p) => p.startsWith('/forest') },
		{
			href: '/cavern/',
			label: 'Cavern',
			icon: 'cavern',
			match: (p) => p.startsWith('/cavern'),
			visible: cavernUnlocked || onCavernRoute
		},
		{ href: '/stats/', label: 'Stats', icon: 'stats', match: (p) => p.startsWith('/stats') }
	]);

	const visibleItems = $derived(items.filter((i) => i.visible !== false));
</script>

<nav
	class="sticky bottom-0 z-30 border-t border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg)_92%,transparent)] backdrop-blur"
	aria-label="Primary"
	style="padding-bottom: var(--spacing-safe-bottom);"
>
	<ul
		class="mx-auto grid max-w-4xl"
		style:grid-template-columns="repeat({visibleItems.length}, minmax(0, 1fr))"
	>
		{#each visibleItems as item (item.href)}
			{@const active = item.match(path)}
			<li>
				<a
					href={item.href}
					class="flex flex-col items-center justify-center gap-0.5 px-2 py-2 text-xs"
					class:text-fg-soft={!active}
					class:text-gold={active}
					aria-current={active ? 'page' : undefined}
					style:color={active ? 'var(--color-gold)' : 'var(--color-fg-soft)'}
				>
					<svg
						class="h-5 w-5"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						{#if item.icon === 'town'}
							<!-- castellated keep -->
							<path d="M3 21V11l3-2v3h3V9l3-2 3 2v3h3V9l3 2v10z" />
							<path d="M3 21h18" />
							<path d="M10 21v-4h4v4" />
						{:else if item.icon === 'forest'}
							<!-- pine tree -->
							<path d="M12 3l5 7h-3l4 6h-4v4h-4v-4H6l4-6H7z" />
						{:else if item.icon === 'cavern'}
							<!-- mountain with cave mouth -->
							<path d="M3 20l6-10 3 4 3-6 6 12z" />
							<path d="M10 20a2 2 0 0 1 4 0" />
						{:else if item.icon === 'stats'}
							<!-- sword -->
							<path d="M14.5 3.5l6 6-9 9-4 1 1-4 9-9z" />
							<path d="M5 19l2 2" />
						{/if}
					</svg>
					<span class="font-display tracking-wider">{item.label}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>
