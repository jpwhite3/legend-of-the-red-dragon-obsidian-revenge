import { expect, test } from '@playwright/test';

/**
 * Phase-9 quest UX smoke. Combat / plot-graph mutations are covered by
 * Vitest. Here we verify the route shell renders correctly for a fresh
 * warrior who has not yet defeated the Red Dragon, and that the Obsidian
 * lair refuses entry.
 */
test.describe("the Mate's Revenge", () => {
	test('quest page nudges a fresh warrior to finish the Red Dragon first', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await page.goto('/load/');
		await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
		await page.getByRole('textbox').first().fill('Greenleaf');
		await page.getByRole('button', { name: 'Begin' }).click();

		await page.goto('/quest/');
		const main = page.getByRole('main');
		// The page only swaps to "The Mate's Revenge" headline AFTER the Red
		// Dragon is defeated. A fresh warrior sees the chronicler intro and a
		// nudge back to the Red Dragon.
		await expect(main.getByRole('heading', { name: /Songs and Stories/i })).toBeVisible();
		await expect(main.getByText(/finish the Red Dragon/i)).toBeVisible();
	});

	test('Obsidian Dragon refuses entry without the plot points', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await page.goto('/load/');
		await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
		await page.getByRole('textbox').first().fill('Greenleaf');
		await page.getByRole('button', { name: 'Begin' }).click();

		await page.goto('/dragon/obsidian/');
		const foyer = page.getByTestId('obsidian-foyer');
		await expect(foyer).toBeVisible();
		await expect(foyer.getByRole('button', { name: /Climb the cliff path/i })).toBeDisabled();
	});

	test('the Heartforge is hidden until Cedrik points the way', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await page.goto('/load/');
		await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
		await page.getByRole('textbox').first().fill('Greenleaf');
		await page.getByRole('button', { name: 'Begin' }).click();

		await page.goto('/town/smith/');
		await expect(page.getByTestId('smith-locked')).toBeVisible();
	});
});
