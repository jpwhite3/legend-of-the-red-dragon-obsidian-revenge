import path from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

const r = (p: string) => path.resolve(__dirname, p);

export default defineConfig({
	// The Svelte plugin teaches Vite (and therefore Vitest) how to compile both
	// `.svelte` components and `.svelte.ts` rune modules. Without it, importing
	// any `*.svelte.ts` file (e.g. settings.svelte.ts) blows up with
	// `$state is not defined` because the runes never get transformed.
	plugins: [svelte()],
	resolve: {
		alias: {
			$lib: r('src/lib'),
			$content: r('src/lib/content'),
			$game: r('src/lib/game'),
			$components: r('src/lib/components'),
			'$app/environment': r('src/lib/test-shims/app-environment.ts'),
			'$app/state': r('src/lib/test-shims/app-state.ts')
		}
	},
	test: {
		environment: 'jsdom',
		environmentOptions: {
			jsdom: { url: 'http://localhost/' }
		},
		globals: true,
		setupFiles: ['./src/lib/test-setup.ts'],
		include: ['src/**/*.{test,spec}.{js,ts}'],
		exclude: ['**/node_modules/**', '**/build/**', '**/.svelte-kit/**', 'src/_diag.test.ts']
	}
});
