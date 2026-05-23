import { expect, test } from '@playwright/test';

/**
 * Phase-6 happy-path: a freshly-created warrior visits the training grounds
 * and the foyer correctly reports they need more XP to challenge their
 * master. Master-fight resolution and the level-up rewards are exhaustively
 * unit-tested in `src/lib/game/engine/progression.test.ts`; this E2E
 * covers the route shell and the gate-banner UX.
 */
test.describe('training grounds', () => {
	test('low-XP warrior sees a closed gate with the deficit reported', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await page.goto('/load/');
		await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
		await expect(page).toHaveURL(/\/create/);
		await page.getByRole('textbox').first().fill('Padawan');
		await page.getByRole('button', { name: 'Begin' }).click();
		await expect(page).toHaveURL(/\/town/);

		await page.getByRole('link', { name: /Warrior Training/i }).click();
		await expect(
			page.getByRole('main').getByRole('heading', { name: /Training Grounds/i })
		).toBeVisible();

		// Foyer panel renders with the player's current master and the locked CTA.
		const foyer = page.getByTestId('master-foyer');
		await expect(foyer).toBeVisible();
		await expect(foyer.getByText(/more experience/i)).toBeVisible();
		const challengeBtn = foyer.getByRole('button', { name: /Challenge/i });
		await expect(challengeBtn).toBeDisabled();
	});

	test('stats sheet shows the title, XP-to-master, and current master', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await page.goto('/load/');
		await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
		await page.getByRole('textbox').first().fill('Stats');
		await page.getByRole('button', { name: 'Begin' }).click();
		await expect(page).toHaveURL(/\/town/);

		await page.goto('/stats/');
		const main = page.getByRole('main');
		await expect(main.getByRole('heading', { name: /Warrior Stats/i })).toBeVisible();
		// XP "0 / 100" should render at level 1 inside the Vital panel.
		await expect(main.getByText(/0\s*\/\s*100/).first()).toBeVisible();
		// Master training section appears with a CTA.
		await expect(main.getByText(/Current master/i)).toBeVisible();
		await expect(main.getByRole('link', { name: /Visit the training grounds/i })).toBeVisible();
	});
});
