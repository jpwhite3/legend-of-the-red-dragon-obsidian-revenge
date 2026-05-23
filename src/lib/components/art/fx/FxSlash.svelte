<script lang="ts">
	type Props = {
		decorative?: boolean;
		reducedMotion?: boolean;
	};
	let { decorative = true, reducedMotion = false }: Props = $props();
</script>

<svg
	viewBox="0 0 120 120"
	role={decorative ? 'presentation' : 'img'}
	aria-hidden={decorative}
	xmlns="http://www.w3.org/2000/svg"
	class="fx-slash"
	class:fx-slash--reduced={reducedMotion}
>
	<g stroke="var(--color-gold)" stroke-width="3" fill="none" stroke-linecap="round">
		<path d="M14 92 L 96 18" />
		<path d="M30 96 L 100 32" opacity="0.6" />
		<path d="M44 100 L 104 46" opacity="0.4" />
	</g>
	<g fill="var(--color-gold)">
		<circle cx="22" cy="86" r="2" />
		<circle cx="92" cy="22" r="3" />
	</g>
</svg>

<style>
	.fx-slash {
		display: block;
		animation: fx-slash-strike 320ms ease-out forwards;
	}
	.fx-slash--reduced {
		animation: none;
		opacity: 0.85;
	}
	@keyframes fx-slash-strike {
		0% {
			opacity: 0;
			transform: translateX(-6px) rotate(-4deg);
		}
		50% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateX(6px) rotate(2deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fx-slash {
			animation: none;
		}
	}
</style>
