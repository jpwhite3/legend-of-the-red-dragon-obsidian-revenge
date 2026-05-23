import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// PWA setup is deferred to Phase 13 (it pulls in a duplicate Vite copy that
// conflicts with the current rolldown-based Vite 8 type system).

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	build: {
		rollupOptions: {
			output: {
				manualChunks(id) {
					// Content tables (creatures, weapons, armor, masters, mounts, companions, titles)
					// are bulky read-only data. Bundle them into a dedicated chunk so the cache
					// can hold them long-term and so SvelteKit hashes for code chunks don't
					// invalidate on content updates.
					if (id.includes('/lib/content/')) return 'content';
					if (id.includes('node_modules/zod/')) return 'zod';
					if (id.includes('node_modules/idb-keyval/')) return 'idb-keyval';
					if (id.includes('node_modules/howler/')) return 'howler';
					return undefined;
				}
			}
		}
	}
});
