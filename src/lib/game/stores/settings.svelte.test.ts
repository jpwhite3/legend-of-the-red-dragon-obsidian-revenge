import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { isMatureUnlocked } from './settings.svelte';

function freshState(adultConsent: boolean) {
	return newWarrior({
		name: 'Tester',
		gender: 'Male',
		race: 'Human',
		className: 'Death Knight',
		adultConsent
	});
}

describe('isMatureUnlocked', () => {
	it('returns false when there is no warrior loaded', () => {
		expect(isMatureUnlocked(null, { matureContent: true })).toBe(false);
		expect(isMatureUnlocked(undefined, { matureContent: true })).toBe(false);
	});

	it('returns false when adultConsent is missing from meta', () => {
		const state = freshState(false);
		expect(isMatureUnlocked(state, { matureContent: true })).toBe(false);
	});

	it('returns false when consent is on but the settings toggle is off', () => {
		const state = freshState(true);
		expect(isMatureUnlocked(state, { matureContent: false })).toBe(false);
	});

	it('returns true only when consent AND settings.matureContent are both on', () => {
		const state = freshState(true);
		expect(isMatureUnlocked(state, { matureContent: true })).toBe(true);
	});

	it('treats a meta where adultConsent is literally false the same as missing', () => {
		const state = freshState(true);
		state.meta.adultConsent = false;
		expect(isMatureUnlocked(state, { matureContent: true })).toBe(false);
	});

	it('treats matureContent as strictly boolean true (no truthy coercion)', () => {
		const state = freshState(true);
		// @ts-expect-error — intentionally passing a non-boolean to confirm strictness
		expect(isMatureUnlocked(state, { matureContent: 1 })).toBe(false);
		// @ts-expect-error — same as above
		expect(isMatureUnlocked(state, { matureContent: 'yes' })).toBe(false);
	});
});
