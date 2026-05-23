<script lang="ts">
	import { settings } from '$game/stores/settings.svelte';

	type Spouse = 'violet' | 'barak' | 'seth';

	type Props = {
		spouse: Spouse;
		/** Two-line vignette: opener and closer (e.g. "She draws the curtains..." / "You wake to..."). */
		setup: string;
		close: string;
	};

	let { spouse, setup, close }: Props = $props();

	const spouseName = $derived(spouse === 'violet' ? 'Violet' : spouse === 'barak' ? 'Barak' : 'Seth');
</script>

<figure
	class="marriage-night"
	class:marriage-night--motion={!settings.reduceMotion}
	aria-label={`Marriage night with ${spouseName}, told as a fade-to-black vignette.`}
>
	<div class="marriage-night__art" aria-hidden="true">
		<svg viewBox="0 0 240 120" preserveAspectRatio="xMidYMid slice" role="img">
			<defs>
				<radialGradient id="mnGlow" cx="50%" cy="65%" r="60%">
					<stop offset="0%" stop-color="var(--color-accent)" stop-opacity="0.85" />
					<stop offset="35%" stop-color="var(--color-accent-soft)" stop-opacity="0.55" />
					<stop offset="100%" stop-color="#000" stop-opacity="0.92" />
				</radialGradient>
			</defs>
			<rect width="240" height="120" fill="#080402" />
			<rect width="240" height="120" fill="url(#mnGlow)" />
			<g opacity="0.85">
				<!-- A lantern silhouette hanging from a hook -->
				<line x1="120" y1="0" x2="120" y2="40" stroke="#2a1a0f" stroke-width="1" />
				<rect x="113" y="40" width="14" height="6" fill="#3a2418" />
				<polygon points="110,46 130,46 128,70 112,70" fill="#1f120a" stroke="#5a3e26" stroke-width="0.6" />
				<circle class="marriage-night__flame" cx="120" cy="58" r="3" fill="var(--color-gold)" />
				<ellipse cx="120" cy="58" rx="6" ry="9" fill="var(--color-accent)" fill-opacity="0.35" />
			</g>
			<rect class="marriage-night__veil" width="240" height="120" fill="#000" opacity="0" />
		</svg>
	</div>

	<figcaption class="marriage-night__prose">
		<p class="marriage-night__line"><em>{setup}</em></p>
		<p class="marriage-night__rule" aria-hidden="true">∗ ∗ ∗</p>
		<p class="marriage-night__line"><em>{close}</em></p>
	</figcaption>
</figure>

<style>
	.marriage-night {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 4px;
		background: linear-gradient(
			180deg,
			color-mix(in srgb, var(--color-bg-raised) 100%, transparent) 0%,
			color-mix(in srgb, var(--color-bg-sunken) 100%, transparent) 100%
		);
		overflow: hidden;
	}

	.marriage-night__art {
		aspect-ratio: 2 / 1;
		width: 100%;
		position: relative;
	}

	.marriage-night__art svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.marriage-night--motion .marriage-night__flame {
		animation: mn-flicker 1.8s ease-in-out infinite;
		transform-origin: 120px 58px;
	}

	.marriage-night--motion .marriage-night__veil {
		animation: mn-veil 4.2s ease-in-out forwards;
	}

	@keyframes mn-flicker {
		0%,
		100% {
			transform: scale(1);
			opacity: 1;
		}
		40% {
			transform: scale(0.85);
			opacity: 0.7;
		}
		70% {
			transform: scale(1.05);
			opacity: 0.9;
		}
	}

	@keyframes mn-veil {
		0% {
			opacity: 0;
		}
		60% {
			opacity: 0;
		}
		100% {
			opacity: 0.55;
		}
	}

	.marriage-night__prose {
		padding: 0.75rem 1rem 1rem;
		text-align: center;
		color: var(--color-fg-soft);
		font-family: var(--font-body);
	}

	.marriage-night__line {
		margin: 0;
		font-size: 0.9375rem;
		line-height: 1.55;
	}

	.marriage-night__rule {
		margin: 0.5rem 0;
		font-family: var(--font-display);
		letter-spacing: 0.5em;
		color: var(--color-fg-muted);
	}

	@media (prefers-reduced-motion: reduce) {
		.marriage-night__flame,
		.marriage-night__veil {
			animation: none !important;
		}
	}
</style>
