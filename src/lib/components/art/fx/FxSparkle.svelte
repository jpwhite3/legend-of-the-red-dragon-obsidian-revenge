<script lang="ts">
	type Props = {
		decorative?: boolean;
		reducedMotion?: boolean;
	};
	let { decorative = true, reducedMotion = false }: Props = $props();
</script>

<svg
	viewBox="0 0 60 60"
	role={decorative ? 'presentation' : 'img'}
	aria-hidden={decorative}
	xmlns="http://www.w3.org/2000/svg"
	class="fx-sparkle"
	class:fx-sparkle--reduced={reducedMotion}
>
	<g fill="var(--color-gold)">
		<polygon points="30,4 33,26 56,30 33,34 30,56 27,34 4,30 27,26" />
		<circle cx="12" cy="14" r="1.5" />
		<circle cx="48" cy="46" r="1.5" />
		<circle cx="48" cy="14" r="1" opacity="0.7" />
		<circle cx="12" cy="46" r="1" opacity="0.7" />
	</g>
</svg>

<style>
	.fx-sparkle {
		display: block;
		animation: fx-sparkle-pop 700ms ease-out forwards;
	}
	.fx-sparkle--reduced {
		animation: none;
	}
	@keyframes fx-sparkle-pop {
		0% {
			opacity: 0;
			transform: scale(0.4) rotate(-20deg);
		}
		40% {
			opacity: 1;
			transform: scale(1) rotate(0deg);
		}
		100% {
			opacity: 0;
			transform: scale(1.1) rotate(20deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fx-sparkle {
			animation: none;
		}
	}
</style>
