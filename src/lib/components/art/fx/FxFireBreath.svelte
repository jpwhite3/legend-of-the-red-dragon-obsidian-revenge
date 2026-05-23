<script lang="ts">
	type Props = {
		decorative?: boolean;
		reducedMotion?: boolean;
	};
	let { decorative = true, reducedMotion = false }: Props = $props();
</script>

<svg
	viewBox="0 0 120 60"
	role={decorative ? 'presentation' : 'img'}
	aria-hidden={decorative}
	xmlns="http://www.w3.org/2000/svg"
	class="fx-fire"
	class:fx-fire--reduced={reducedMotion}
>
	<defs>
		<radialGradient id="fx-fire-grad" cx="20%" cy="50%" r="80%">
			<stop offset="0%" stop-color="#fff5b1" stop-opacity="1" />
			<stop offset="40%" stop-color="#ffb347" stop-opacity="0.85" />
			<stop offset="80%" stop-color="#7a1f1f" stop-opacity="0.5" />
			<stop offset="100%" stop-color="#7a1f1f" stop-opacity="0" />
		</radialGradient>
	</defs>
	<path
		d="M2 30 Q 26 8 56 22 Q 80 14 110 26 Q 100 32 110 36 Q 80 50 56 38 Q 26 54 2 30 Z"
		fill="url(#fx-fire-grad)"
	/>
	<g fill="#fff5b1" opacity="0.85">
		<circle cx="80" cy="22" r="2" />
		<circle cx="100" cy="32" r="1.4" />
		<circle cx="62" cy="36" r="1.6" />
		<circle cx="44" cy="20" r="1.4" />
	</g>
</svg>

<style>
	.fx-fire {
		display: block;
		animation: fx-fire-spit 600ms ease-out forwards;
	}
	.fx-fire--reduced {
		animation: none;
		opacity: 0.9;
	}
	@keyframes fx-fire-spit {
		0% {
			opacity: 0;
			transform: scaleX(0.4);
			transform-origin: left center;
		}
		35% {
			opacity: 1;
			transform: scaleX(1);
		}
		100% {
			opacity: 0;
			transform: scaleX(1.05);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fx-fire {
			animation: none;
		}
	}
</style>
