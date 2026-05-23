import { browser } from '$app/environment';
import type { GameState } from '../schema';

export type Theme = 'parchment' | 'parchment-light' | 'crt';

const STORAGE_KEY = 'lord:settings';

type SettingsShape = {
	theme: Theme;
	matureContent: boolean;
	reduceMotion: boolean;
	audio: boolean;
};

const DEFAULTS: SettingsShape = {
	theme: 'parchment',
	matureContent: false,
	reduceMotion: false,
	audio: false
};

function readFromStorage(): SettingsShape {
	if (!browser) return DEFAULTS;
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return DEFAULTS;
		const parsed = JSON.parse(raw) as Partial<SettingsShape>;
		return {
			theme:
				parsed.theme === 'parchment-light' || parsed.theme === 'crt' ? parsed.theme : 'parchment',
			matureContent: parsed.matureContent === true,
			reduceMotion: parsed.reduceMotion === true,
			audio: parsed.audio === true
		};
	} catch {
		return DEFAULTS;
	}
}

function writeToStorage(s: SettingsShape): void {
	if (!browser) return;
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
	} catch {
		// quota / privacy mode — silently ignore
	}
}

class SettingsStore {
	#state = $state<SettingsShape>(readFromStorage());

	get theme() {
		return this.#state.theme;
	}
	set theme(v: Theme) {
		this.#state.theme = v;
		writeToStorage($state.snapshot(this.#state));
		this.#applyTheme(v);
	}

	get matureContent() {
		return this.#state.matureContent;
	}
	set matureContent(v: boolean) {
		this.#state.matureContent = v;
		writeToStorage($state.snapshot(this.#state));
	}

	get reduceMotion() {
		return this.#state.reduceMotion;
	}
	set reduceMotion(v: boolean) {
		this.#state.reduceMotion = v;
		writeToStorage($state.snapshot(this.#state));
	}

	get audio() {
		return this.#state.audio;
	}
	set audio(v: boolean) {
		this.#state.audio = v;
		writeToStorage($state.snapshot(this.#state));
		void this.#applyAudio(v);
	}

	#applyTheme(theme: Theme): void {
		if (!browser) return;
		document.documentElement.dataset.theme = theme;
	}

	async #applyAudio(enabled: boolean): Promise<void> {
		if (!browser) return;
		// Lazy import so disabling audio (the default) keeps Howler out of the bundle.
		const { audio } = await import('$lib/audio/audio');
		await audio.setEnabled(enabled);
	}

	/** Sync the DOM with the persisted theme on initial mount. */
	hydrate(): void {
		this.#applyTheme(this.#state.theme);
		void this.#applyAudio(this.#state.audio);
	}
}

export const settings = new SettingsStore();

/**
 * Effective mature-content gate.
 *
 * Mature content (adult flirts, Cavern Women, fade-to-black marriage nights,
 * STD risk) is only available when BOTH:
 *   1. the warrior was created with adultConsent === true (a 18+ affirmation
 *      that cannot be flipped after creation), and
 *   2. the runtime settings.matureContent toggle is on (so the player can
 *      temporarily hide mature content without losing the consent).
 *
 * Pass the live SettingsStore (or any subset with a matureContent boolean)
 * so call sites stay reactive in Svelte 5 runes.
 */
export function isMatureUnlocked(
	state: GameState | null | undefined,
	store: { matureContent: boolean } = settings
): boolean {
	if (!state) return false;
	if (!state.meta?.adultConsent) return false;
	return store.matureContent === true;
}
