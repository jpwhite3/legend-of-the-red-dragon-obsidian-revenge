import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('$app/environment', () => ({ browser: true }));

const playSpy = vi.fn();
const stopSpy = vi.fn();
const fadeSpy = vi.fn();
const volumeSpy = vi.fn();
const playingSpy = vi.fn().mockReturnValue(false);

class MockHowl {
	constructor(public opts: { src: string[]; loop?: boolean }) {}
	play() {
		playSpy(this.opts.src[0]);
		return 0;
	}
	stop() {
		stopSpy(this.opts.src[0]);
	}
	fade(from: number, to: number, ms: number) {
		fadeSpy(this.opts.src[0], from, to, ms);
	}
	volume(v: number) {
		volumeSpy(this.opts.src[0], v);
	}
	playing() {
		return playingSpy();
	}
	unload() {}
}

vi.mock('howler', () => ({ Howl: MockHowl }));

beforeEach(() => {
	playSpy.mockClear();
	stopSpy.mockClear();
	fadeSpy.mockClear();
	volumeSpy.mockClear();
	vi.resetModules();
});

describe('audio controller', () => {
	it('does nothing while disabled (default)', async () => {
		const { audio } = await import('./audio');
		await audio.sfx('slash');
		await audio.playTrack('forest');
		expect(playSpy).not.toHaveBeenCalled();
	});

	it('plays sfx after enabling', async () => {
		const { audio } = await import('./audio');
		await audio.setEnabled(true);
		await audio.sfx('slash');
		expect(playSpy).toHaveBeenCalledWith(expect.stringContaining('slash.mp3'));
	});

	it('starts a track and switches to a different one', async () => {
		const { audio } = await import('./audio');
		await audio.setEnabled(true);
		await audio.playTrack('town');
		expect(playSpy).toHaveBeenCalledWith(expect.stringContaining('town.mp3'));
		playingSpy.mockReturnValueOnce(true);
		await audio.playTrack('forest');
		expect(playSpy).toHaveBeenCalledWith(expect.stringContaining('forest.mp3'));
	});

	it('stops audio when disabled again', async () => {
		const { audio } = await import('./audio');
		await audio.setEnabled(true);
		await audio.playTrack('town');
		await audio.setEnabled(false);
		expect(stopSpy).toHaveBeenCalled();
	});
});
