import { test, expect } from '@playwright/test';

test.describe('app shell smoke', () => {
	test('title screen loads with primary actions', async ({ page }) => {
		await page.goto('/');
		await expect(
			page.getByRole('main').getByRole('heading', { name: /Legend of the Red Dragon/i })
		).toBeVisible();
		await expect(
			page.getByRole('link', { name: /Begin a New Warrior|Choose a Warrior/i })
		).toBeVisible();
		await expect(page.getByRole('link', { name: /Preferences/i })).toBeVisible();
	});

	test('bottom nav navigates between primary screens', async ({ page }) => {
		await page.goto('/');
		const main = page.getByRole('main');
		await page.getByRole('link', { name: /^Town$/ }).click();
		await expect(main.getByRole('heading', { name: /Town of Tradeway/i })).toBeVisible();

		await page.getByRole('link', { name: /^Forest$/ }).click();
		await expect(main.getByRole('heading', { name: /Whispering Woods/i })).toBeVisible();
	});

	test('settings persists theme choice', async ({ page }) => {
		await page.goto('/settings/');
		await page.getByLabel(/CRT terminal/).check();
		// Wait for the theme to actually apply to the DOM — the setter writes
		// localStorage *and* mutates `document.documentElement.dataset.theme`
		// synchronously, so once we observe 'crt' in the DOM the storage write
		// has already happened. Without this wait, mobile-safari sometimes
		// reloads before the change-event handler runs.
		await expect
			.poll(() => page.evaluate(() => document.documentElement.dataset.theme), {
				timeout: 5000
			})
			.toBe('crt');
		await page.reload();
		const theme = await page.evaluate(() => document.documentElement.dataset.theme);
		expect(theme).toBe('crt');
	});
});
