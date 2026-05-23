import { expect, test } from '@playwright/test';

/**
 * Phase-5 happy-path: a fresh warrior can use every primary town service
 * and we verify the visible side-effects (gold movements, HP refill, etc).
 *
 * Webkit is currently flaky on the harness machine for IndexedDB-heavy
 * flows; this test is skipped there until we revisit Phase 13 / PWA.
 */
test.describe('town services', () => {
	test('warrior can bank, heal at the inn, and browse the weapon shop', async ({ page }) => {
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await page.goto('/load/');
		await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
		await expect(page).toHaveURL(/\/create/);
		await page.getByRole('textbox').first().fill('Tester');
		await page.getByRole('button', { name: 'Begin' }).click();
		await expect(page).toHaveURL(/\/town/);

		// --- BANK: deposit 30 gold, then withdraw all ---
		await page.getByRole('link', { name: /^Bank/ }).click();
		await expect(
			page.getByRole('main').getByRole('heading', { name: /Tradeway Bank/i })
		).toBeVisible();

		await page.getByPlaceholder('Blank = deposit everything').fill('30');
		await page.getByRole('button', { name: /^Deposit$/i }).click();
		await expect(page.getByText(/Deposited 30 gold/i)).toBeVisible();

		// Leave the field blank — withdraw the whole balance.
		await page.getByPlaceholder('Blank = withdraw everything').fill('');
		await page.getByRole('button', { name: /^Withdraw$/i }).click();
		await expect(page.getByText(/Withdrew 30 gold/i)).toBeVisible();

		// --- INN: rent a room from the purse, HP refills ---
		await page.getByRole('link', { name: /Return to Town/i }).click();
		await page.getByRole('link', { name: /^The Inn/ }).click();
		await expect(
			page.getByRole('main').getByRole('heading', { name: /Slumbering Hare/i })
		).toBeVisible();
		const roomBtn = page.getByRole('button', { name: /Pay \d+ gold \(purse\)/i });
		await expect(roomBtn).toBeVisible();
		await roomBtn.click();
		await expect(page.getByText(/HP restored/i)).toBeVisible();

		// --- WEAPON SHOP: catalog renders and the affordability gate engages ---
		// A fresh warrior with 40g left after the inn cannot afford a 48g tier-1
		// blade (no trade-in from Fists), so all tier-1 buttons must be disabled.
		// Buying a weapon is exercised in the unit-test suite (`economy.test.ts`).
		await page.getByRole('link', { name: /Return to Town/i }).click();
		await page.getByRole('link', { name: /^Weaponry/ }).click();
		await expect(page.getByRole('main').getByRole('heading', { name: /MightyE/i })).toBeVisible();
		const tier1Card = page.locator('section.panel', { hasText: 'Tier 1' });
		await expect(tier1Card).toBeVisible();
		const firstWeaponBtn = tier1Card.getByRole('button').first();
		await expect(firstWeaponBtn).toBeDisabled();
	});
});
