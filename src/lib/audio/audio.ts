/**
 * Audio facade. Howler is dynamically imported so the bundle stays slim
 * when audio is disabled (the default).
 *
 * SFX events:
 *   slash, hit, victory, defeat, level-up, gold, gem, dragon-roar
 *
 * Soundtrack tracks (looping):
 *   town, forest, dragon
 *
 * Calls are no-ops in SSR or when audio is disabled.
 */
import { browser } from '$app/environment';

type HowlInstance = {
	play(): number;
	stop(): unknown;
	fade(from: number, to: number, ms: number): unknown;
	volume(v: number): unknown;
	playing(): boolean;
	unload(): unknown;
};

type HowlConstructor = new (opts: {
	src: string[];
	loop?: boolean;
	volume?: number;
	preload?: boolean;
	html5?: boolean;
}) => HowlInstance;

type HowlerStatic = { Howl: HowlConstructor };

export type SfxId =
	| 'slash'
	| 'hit'
	| 'victory'
	| 'defeat'
	| 'level-up'
	| 'gold'
	| 'gem'
	| 'dragon-roar';

export type TrackId = 'town' | 'forest' | 'dragon';

const SFX_VOLUME = 0.6;
const MUSIC_VOLUME = 0.35;
const FADE_MS = 600;

class AudioController {
	#enabled = false;
	#howler: HowlerStatic | null = null;
	#sfx = new Map<SfxId, HowlInstance>();
	#tracks = new Map<TrackId, HowlInstance>();
	#currentTrack: TrackId | null = null;
	#loadingHowler: Promise<HowlerStatic | null> | null = null;

	get enabled() {
		return this.#enabled;
	}

	/** Turn audio on/off. When disabled, all sounds stop and resources stay unloaded. */
	async setEnabled(value: boolean): Promise<void> {
		if (this.#enabled === value) return;
		this.#enabled = value;
		if (!value) this.#stopAll();
	}

	async #ensureHowler(): Promise<HowlerStatic | null> {
		if (!browser) return null;
		if (this.#howler) return this.#howler;
		if (!this.#loadingHowler) {
			this.#loadingHowler = import('howler')
				.then((m) => {
					this.#howler = m as unknown as HowlerStatic;
					return this.#howler;
				})
				.catch(() => null);
		}
		return this.#loadingHowler;
	}

	#stopAll(): void {
		for (const t of this.#tracks.values()) t.stop();
		this.#currentTrack = null;
	}

	async sfx(id: SfxId): Promise<void> {
		if (!this.#enabled) return;
		const howler = await this.#ensureHowler();
		if (!howler) return;

		let inst = this.#sfx.get(id);
		if (!inst) {
			inst = new howler.Howl({
				src: [`/audio/sfx/${id}.mp3`],
				volume: SFX_VOLUME,
				preload: true,
				html5: false
			});
			this.#sfx.set(id, inst);
		}
		try {
			inst.play();
		} catch {
			// Audio failures should never break gameplay.
		}
	}

	async playTrack(id: TrackId): Promise<void> {
		if (!this.#enabled) return;
		if (this.#currentTrack === id) return;

		const howler = await this.#ensureHowler();
		if (!howler) return;

		const previous = this.#currentTrack ? (this.#tracks.get(this.#currentTrack) ?? null) : null;
		if (previous && previous.playing()) {
			previous.fade(MUSIC_VOLUME, 0, FADE_MS);
			setTimeout(() => previous.stop(), FADE_MS + 50);
		}

		let next = this.#tracks.get(id);
		if (!next) {
			next = new howler.Howl({
				src: [`/audio/music/${id}.mp3`],
				loop: true,
				volume: 0,
				html5: true,
				preload: true
			});
			this.#tracks.set(id, next);
		}
		try {
			next.volume(0);
			next.play();
			next.fade(0, MUSIC_VOLUME, FADE_MS);
			this.#currentTrack = id;
		} catch {
			// ignore
		}
	}

	stopTrack(): void {
		if (!this.#currentTrack) return;
		const cur = this.#tracks.get(this.#currentTrack);
		if (cur) {
			cur.fade(MUSIC_VOLUME, 0, FADE_MS);
			setTimeout(() => cur.stop(), FADE_MS + 50);
		}
		this.#currentTrack = null;
	}
}

export const audio = new AudioController();
