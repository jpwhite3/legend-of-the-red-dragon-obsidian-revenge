/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true" />
/// <reference lib="esnext" />
/// <reference lib="webworker" />

/**
 * SvelteKit-native service worker. Caches the build manifest + static assets
 * for offline-first play. Game state itself is persisted in IndexedDB via
 * idb-keyval, so the SW only has to keep the shell + content tables warm.
 */

import { build, files, version } from '$service-worker';

declare const self: ServiceWorkerGlobalScope;

const CACHE = `lord-cache-${version}`;
const ASSETS = [...build, ...files];

self.addEventListener('install', (event) => {
	async function addFiles() {
		const cache = await caches.open(CACHE);
		await cache.addAll(ASSETS);
	}
	event.waitUntil(addFiles());
});

self.addEventListener('activate', (event) => {
	async function deleteOld() {
		for (const key of await caches.keys()) {
			if (key !== CACHE) await caches.delete(key);
		}
		await self.clients.claim();
	}
	event.waitUntil(deleteOld());
});

self.addEventListener('fetch', (event) => {
	if (event.request.method !== 'GET') return;
	const url = new URL(event.request.url);
	if (url.origin !== self.location.origin) return;

	async function respond(): Promise<Response> {
		const cache = await caches.open(CACHE);

		// Build artefacts are content-addressed; serve from cache and never bust.
		if (ASSETS.includes(url.pathname)) {
			const cached = await cache.match(url.pathname);
			if (cached) return cached;
		}

		// Network-first for navigations + everything else, but fall back to
		// the cached copy when offline.
		try {
			const response = await fetch(event.request);
			if (response.status === 200) {
				cache.put(event.request, response.clone());
			}
			return response;
		} catch {
			const cached = await cache.match(event.request);
			if (cached) return cached;
			throw new Error('offline and not cached');
		}
	}

	event.respondWith(respond());
});
