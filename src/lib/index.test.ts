import { describe, expect, it } from 'vitest';
import { APP_NAME, APP_VERSION } from './index';

describe('app metadata', () => {
	it('exports a stable app name', () => {
		expect(APP_NAME).toBe('Legend of the Red Dragon');
	});

	it('declares a semver version', () => {
		expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+/);
	});
});
