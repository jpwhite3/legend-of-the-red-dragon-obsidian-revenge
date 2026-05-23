import { expect, test } from '@playwright/test';

/**
 * Phase-8 dragon UX smoke. The full fight loop is covered by
 * `src/lib/game/engine/dragons.test.ts`; here we just verify the route
 * shell, the closed-gate state for a low-level warrior, and that the
 * Hall of Fame page renders cleanly with no entries.
 */
test.describe('the Red Dragon', () => {
	test('low-level warrior cannot enter the cave', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await page.goto('/load/');
		await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
		await page.getByRole('textbox').first().fill('Greenleaf');
		await page.getByRole('button', { name: 'Begin' }).click();

		await page.goto('/dragon/');
		const foyer = page.getByTestId('dragon-foyer');
		await expect(foyer).toBeVisible();
		await expect(foyer.getByText(/training first/i)).toBeVisible();
		await expect(foyer.getByRole('button', { name: /Enter the cave/i })).toBeDisabled();
	});

	test('hall of fame renders an empty slate with no kills', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await page.goto('/hall-of-fame/');
		await expect(page.getByRole('heading', { name: /Hall of Fame/i }).first()).toBeVisible();
		// Empty state.
		await expect(page.getByText(/blank — and waiting/i)).toBeVisible();
	});
});
