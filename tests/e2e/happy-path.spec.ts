import { expect, test } from '@playwright/test';

/**
 * Phase-12 full happy-path: new game → forest → training → bank → inn → dragon.
 *
 * The harness uses a deterministic RNG seed (set via the create form's "Begin")
 * so encounter outcomes are reproducible enough for navigation smoke. We do
 * NOT assert specific combat numbers — only that the flow proceeds and that
 * the dragon gate actually engages for an under-leveled warrior.
 */
test.describe('happy path', () => {
	test('new warrior tours the kingdom and finds the dragon gate', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit indexeddb flake');

		const main = page.getByRole('main');

		// --- New game ----------------------------------------------------------
		await page.goto('/load/');
		await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
		await expect(page).toHaveURL(/\/create/);

		await page.getByRole('textbox').first().fill('Pathfinder');
		await page.getByRole('button', { name: 'Begin' }).click();
		await expect(page).toHaveURL(/\/town/);

		// Town scene art is present.
		await expect(main.getByRole('heading', { name: /Tradeway/ })).toBeVisible();

		// --- Forest ------------------------------------------------------------
		await main.getByRole('link', { name: /^Forest/ }).click();
		await expect(main.getByRole('heading', { name: /Whispering Woods/i })).toBeVisible();

		// Forest fights remaining is non-zero on day 1.
		const turns = page.getByTestId('forest-turns');
		await expect(turns).toBeVisible();
		const turnsText = await turns.textContent();
		expect(Number(turnsText ?? '0')).toBeGreaterThan(0);

		// --- Training ----------------------------------------------------------
		await page.getByRole('link', { name: /Return to Town/i }).click();
		await main.getByRole('link', { name: /Warrior Training/ }).click();
		await expect(main.getByRole('heading', { name: /Training Grounds/i })).toBeVisible();

		// --- Bank --------------------------------------------------------------
		await page.getByRole('link', { name: /Return to Town/i }).click();
		await main.getByRole('link', { name: /^Bank/ }).click();
		await expect(main.getByRole('heading', { name: /Tradeway Bank/i })).toBeVisible();

		await page.getByPlaceholder('Blank = deposit everything').fill('10');
		await page.getByRole('button', { name: /^Deposit$/i }).click();
		await expect(page.getByText(/Deposited 10 gold/i)).toBeVisible();

		// --- Inn ---------------------------------------------------------------
		await page.getByRole('link', { name: /Return to Town/i }).click();
		await main.getByRole('link', { name: /^The Inn/ }).click();
		await expect(main.getByRole('heading', { name: /Slumbering Hare/i })).toBeVisible();

		// The bartender and the bard are both rendered.
		await expect(page.getByText(/Cedrik/)).toBeVisible();
		await expect(page.getByText(/Seth Able/)).toBeVisible();

		// --- Dragon (gated) ----------------------------------------------------
		// The town-hub Dragon Cave tile is hidden until the player nears
		// `MAX_LEVEL`, so a fresh warrior reaches the cave only via direct URL
		// (or, in normal play, the dragon-foyer breadcrumb). Confirming the
		// gate copy here — not the tile — is what this test cares about.
		await page.goto('/dragon/');
		await expect(main.getByRole('heading', { name: /Red Dragon/i })).toBeVisible();

		// A level-1 warrior cannot enter the cave.
		await expect(main.getByText(/more level/i)).toBeVisible();
	});
});
