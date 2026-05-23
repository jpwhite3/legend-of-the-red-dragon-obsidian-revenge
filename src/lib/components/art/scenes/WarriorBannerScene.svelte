<script lang="ts">
	/**
	 * Warrior Banner — a heraldic class crest used at the top of the Stats
	 * page. The crest has no PNG asset — it's a small inline SVG sized to
	 * the same SceneFrame aspect ratio so the page reads visually like the
	 * rest of the app.
	 *
	 * The banner adapts to:
	 *   - className  — chooses a sigil (sword / star / dagger)
	 *   - level      — determines tier color (low/mid/high)
	 *   - dragonKills — adds a faint draconic ring once dragonKills >= 1
	 *   - alive      — drains the palette for fallen warriors
	 */
	import type { ClassName } from '$game/constants';

	let {
		className,
		level,
		dragonKills,
		alive = true
	}: {
		className: ClassName;
		level: number;
		dragonKills: number;
		alive?: boolean;
	} = $props();

	const tier = $derived(level <= 5 ? 'low' : level <= 10 ? 'mid' : 'high');
</script>

<div class="banner banner--{tier}" class:banner--fallen={!alive} aria-hidden="true">
	<svg viewBox="0 0 800 450" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
		<defs>
			<radialGradient id="warriorBannerSky" cx="50%" cy="40%" r="65%">
				<stop offset="0%" stop-color="var(--banner-sky-bright)" />
				<stop offset="100%" stop-color="var(--banner-sky-dark)" />
			</radialGradient>
			<linearGradient id="warriorBannerCloth" x1="0%" y1="0%" x2="0%" y2="100%">
				<stop offset="0%" stop-color="var(--banner-cloth-light)" />
				<stop offset="100%" stop-color="var(--banner-cloth-dark)" />
			</linearGradient>
		</defs>

		<rect x="0" y="0" width="800" height="450" fill="url(#warriorBannerSky)" />

		<g opacity="0.35">
			<path
				d="M0 380 L120 340 L260 360 L420 320 L580 350 L720 330 L800 355 L800 450 L0 450 Z"
				fill="var(--banner-mountains)"
			/>
		</g>

		<g transform="translate(400 225)">
			<path
				d="M-150 -180 Q-140 -200 -120 -200 L120 -200 Q140 -200 150 -180 L150 140 Q150 170 130 180 L0 220 L-130 180 Q-150 170 -150 140 Z"
				fill="url(#warriorBannerCloth)"
				stroke="var(--banner-trim)"
				stroke-width="3"
			/>

			{#if dragonKills > 0}
				<circle cx="0" cy="-30" r="120" fill="none" stroke="var(--banner-aura)" stroke-width="2" stroke-dasharray="4 6" opacity="0.55" />
				<circle cx="0" cy="-30" r="92" fill="none" stroke="var(--banner-aura)" stroke-width="1.5" opacity="0.4" />
			{/if}

			{#if className === 'Death Knight'}
				<g transform="translate(0 -30)">
					<path
						d="M0 -90 L18 -50 L18 60 L8 70 L8 95 L-8 95 L-8 70 L-18 60 L-18 -50 Z"
						fill="var(--banner-sigil)"
						stroke="var(--banner-trim)"
						stroke-width="2"
					/>
					<rect x="-32" y="-55" width="64" height="6" fill="var(--banner-trim)" />
					<rect x="-2" y="55" width="4" height="40" fill="var(--banner-trim)" />
				</g>
			{:else if className === 'Mystical'}
				<g transform="translate(0 -30)">
					<polygon
						points="0,-90 22,-30 86,-30 34,8 54,72 0,32 -54,72 -34,8 -86,-30 -22,-30"
						fill="var(--banner-sigil)"
						stroke="var(--banner-trim)"
						stroke-width="2"
					/>
				</g>
			{:else}
				<g transform="translate(0 -30)">
					<path
						d="M0 -85 L12 -50 L12 50 L0 65 L-12 50 L-12 -50 Z"
						fill="var(--banner-sigil)"
						stroke="var(--banner-trim)"
						stroke-width="2"
					/>
					<rect x="-22" y="-55" width="44" height="5" fill="var(--banner-trim)" />
					<path
						d="M-30 75 L0 100 L30 75"
						fill="none"
						stroke="var(--banner-trim)"
						stroke-width="2"
					/>
				</g>
			{/if}
		</g>

		<g transform="translate(400 415)" text-anchor="middle">
			<text
				font-family="Cinzel, serif"
				font-size="22"
				fill="var(--banner-text)"
				letter-spacing="3"
			>
				LEVEL {level}
			</text>
		</g>
	</svg>
</div>

<style>
	.banner {
		position: relative;
		width: 100%;
		height: 100%;
		--banner-sky-bright: var(--color-bg-raised);
		--banner-sky-dark: var(--color-bg);
		--banner-mountains: color-mix(in srgb, var(--color-bg) 40%, var(--color-fg-muted));
		--banner-cloth-light: var(--color-bg-raised);
		--banner-cloth-dark: var(--color-bg);
		--banner-trim: var(--color-gold);
		--banner-text: var(--color-gold);
		--banner-sigil: var(--color-gold);
		--banner-aura: var(--color-blood);
	}
	.banner--low {
		--banner-sigil: color-mix(in srgb, var(--color-fg) 70%, var(--color-bg));
		--banner-trim: color-mix(in srgb, var(--color-gold) 70%, transparent);
	}
	.banner--mid {
		--banner-sigil: var(--color-gold);
	}
	.banner--high {
		--banner-sigil: var(--color-accent);
		--banner-trim: var(--color-gold);
	}
	.banner--fallen :global(svg) {
		filter: grayscale(0.85) brightness(0.7);
	}
	.banner :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
