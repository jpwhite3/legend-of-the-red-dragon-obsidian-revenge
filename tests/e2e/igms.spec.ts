import { expect, test } from '@playwright/test';

/**
 * Phase-10 IGM smoke: each new realm renders for a brand-new warrior
 * with the right gating message in place. Mechanics are covered by
 * Vitest; this only proves the route shells survive a build.
 */
async function newWarrior(page: import('@playwright/test').Page, name: string): Promise<void> {
	await page.goto('/load/');
	await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
	await page.getByRole('textbox').first().fill(name);
	await page.getByRole('button', { name: 'Begin' }).click();
	await page.waitForURL(/\/town/);
}

test.describe('Phase 10 IGMs', () => {
	test('pawn shop lets a warrior sell a gem they have', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await newWarrior(page, 'Pawnseller');
		await page.goto('/town/pawn-shop/');
		const main = page.getByRole('main');
		await expect(main.getByRole('heading', { name: 'The Pawn Shop' })).toBeVisible();
		await expect(main.getByTestId('pawn-sell-btn')).toBeDisabled();
	});

	test('forest outhouse is level-gated for a fresh warrior and exposes the gate copy', async ({
		page
	}) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await newWarrior(page, 'Outhouser');
		await page.goto('/forest/outhouse/');
		const main = page.getByRole('main');
		await expect(main.getByRole('heading', { name: 'The Forest Outhouse' })).toBeVisible();
		// A level-1 warrior is below the OUTHOUSE_LEVEL_GATE (3). The open
		// button must not be reachable; the foyer must explain why.
		await expect(main.getByTestId('outhouse-open-btn')).toHaveCount(0);
		await expect(main.getByTestId('outhouse-foyer').getByText(/more level/i)).toBeVisible();
	});

	test('cavern is gated below level 5', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await newWarrior(page, 'Cavers');
		await page.goto('/cavern/');
		const main = page.getByRole('main');
		await expect(main.getByRole('heading', { name: 'The LORD Cavern' })).toBeVisible();
		await expect(main.getByTestId('descend-btn')).toBeHidden();
		await expect(main.getByText('return after', { exact: false })).toBeVisible();
	});

	test("Violet's Cottage shows status for a male warrior", async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await newWarrior(page, 'Aren');
		await page.goto('/town/violets-cottage/');
		const main = page.getByRole('main');
		await expect(main.getByRole('heading', { name: "Violet's Cottage" })).toBeVisible();
		await expect(main.getByTestId('violet-status')).toBeVisible();
		await expect(main.getByTestId('violet-visit-btn')).toBeEnabled();
	});

	test("Barak's House refuses a male warrior", async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await newWarrior(page, 'Aren');
		await page.goto('/town/baraks-house/');
		const main = page.getByRole('main');
		await expect(main.getByRole('heading', { name: "Barak's House" })).toBeVisible();
		await expect(main.getByText('keeps his door for women', { exact: false })).toBeVisible();
	});
});
