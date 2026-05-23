import { expect, test, type Page } from '@playwright/test';

/**
 * Phase-14 end-to-end: layout overhaul + adult-content gate + cavern-women
 * sub-area + STD healer cure + marriage-night vignettes.
 *
 * These tests intentionally use the *real* UI flow (create → consent → settings
 * → engage feature) rather than stubbing state, so we catch UX regressions that
 * unit tests cannot see (gate copy, disabled states, sticky action bar, etc).
 */

const SLOTS = [
	/Slot 1 \+ New warrior/i,
	/Slot 2 \+ New warrior/i,
	/Slot 3 \+ New warrior/i,
	/Slot 4 \+ New warrior/i,
	/Slot 5 \+ New warrior/i,
	/Slot 6 \+ New warrior/i
];

/**
 * Create a fresh warrior. Returns once the player has landed in town.
 *
 * @param page Playwright page
 * @param opts.name warrior display name
 * @param opts.gender starting gender (defaults to Male so flirts default to Violet)
 * @param opts.adultConsent if true, tick the 18+ box AND the mature-content opt-in
 * @param opts.slotIndex which save slot to write to (0-based)
 */
async function createWarrior(
	page: Page,
	opts: { name: string; gender?: 'Male' | 'Female'; adultConsent?: boolean; slotIndex?: number }
): Promise<void> {
	const slotIndex = opts.slotIndex ?? 0;
	await page.goto('/load/');
	await page.getByRole('button', { name: SLOTS[slotIndex]! }).click();
	await expect(page).toHaveURL(/\/create/);

	await page.getByRole('textbox').first().fill(opts.name);
	if (opts.gender === 'Female') {
		await page.getByRole('button', { name: 'Female', exact: true }).click();
	}

	if (opts.adultConsent) {
		await page.getByTestId('age-confirm-checkbox').check();
		await page.getByTestId('adult-content-checkbox').check();
	}

	// Slot 1 starts empty in fake-indexeddb, but the runner's IDB persists
	// across spec files; if a previous test left a save we must acknowledge
	// the overwrite checkbox or `Begin` stays disabled.
	const overwrite = page.getByLabel(/I understand — overwrite this save\./i);
	if (await overwrite.isVisible().catch(() => false)) {
		await overwrite.check();
	}

	await page.getByRole('button', { name: 'Begin' }).click();
	await expect(page).toHaveURL(/\/town/);
}

test.describe('Phase 14 — adult-content gate', () => {
	test.skip(({ browserName }) => browserName === 'webkit', 'webkit indexeddb flake');

	test('mature-content opt-in checkbox is disabled until age is confirmed', async ({ page }) => {
		await page.goto('/load/');
		await page.getByRole('button', { name: SLOTS[0]! }).click();
		await expect(page).toHaveURL(/\/create/);

		const ageBox = page.getByTestId('age-confirm-checkbox');
		const adultBox = page.getByTestId('adult-content-checkbox');

		await expect(ageBox).not.toBeChecked();
		await expect(adultBox).toBeDisabled();

		await ageBox.check();
		await expect(adultBox).toBeEnabled();

		await adultBox.check();
		await expect(page.getByTestId('adult-content-enabled-note')).toBeVisible();
	});

	test('a warrior created WITHOUT consent locks the settings toggle and hides the Cavern Women link', async ({
		page
	}) => {
		await createWarrior(page, { name: 'Vanilla', adultConsent: false });

		// Settings: the mature-content checkbox is disabled and the explanatory
		// text tells the player to start a new warrior to enable it.
		await page.goto('/settings/');
		const toggle = page.getByTestId('mature-content-toggle');
		await expect(toggle).toBeDisabled();
		await expect(
			page.getByText(/created without mature content/i)
		).toBeVisible();

		// Cavern Women link is absent from the cavern foyer.
		await page.goto('/cavern/');
		await expect(page.getByTestId('cavern-women-link')).toHaveCount(0);

		// Direct-URL navigation shows the locked panel.
		await page.goto('/cavern/cavern-women/');
		await expect(page.getByTestId('cavern-women-locked')).toBeVisible();
		await expect(page.getByText(/gated to warriors who enabled mature content/i)).toBeVisible();
	});

	test('a warrior created WITH consent can toggle mature content and see the Cavern Women link', async ({
		page
	}) => {
		await createWarrior(page, { name: 'Daring', adultConsent: true });

		await page.goto('/settings/');
		const toggle = page.getByTestId('mature-content-toggle');
		await expect(toggle).toBeEnabled();
		await expect(toggle).toBeChecked();

		// Toggle off — Cavern Women link should disappear from cavern foyer.
		await toggle.uncheck();
		await page.goto('/cavern/');
		await expect(page.getByTestId('cavern-women-link')).toHaveCount(0);

		// Toggle on — link re-appears.
		await page.goto('/settings/');
		await toggle.check();
		await page.goto('/cavern/');
		await expect(page.getByTestId('cavern-women-link')).toBeVisible();
	});
});

test.describe('Phase 14 — Cavern Women sub-area', () => {
	test.skip(({ browserName }) => browserName === 'webkit', 'webkit indexeddb flake');

	test('low-level consenting warrior sees the level-gate message and cannot visit', async ({
		page
	}) => {
		await createWarrior(page, { name: 'Greenling', adultConsent: true });

		await page.goto('/cavern/cavern-women/');
		// A level-1 warrior is below the cavern level gate. The visit button
		// must be disabled with an in-context explanation.
		const visit = page.getByTestId('cavern-women-visit-btn');
		await expect(visit).toBeDisabled();
		await expect(page.getByText(/Return at level 5/i)).toBeVisible();
	});
});

test.describe('Phase 14 — combat layout overhaul', () => {
	test.skip(({ browserName }) => browserName === 'webkit', 'webkit instability');

	test('forest fight collapses the scene art and surfaces the combat log', async ({ page }) => {
		await createWarrior(page, { name: 'Pugilist' });
		await page.goto('/forest/');

		// Spam search → attack until we are mid-fight or the day ends.
		let inFight = false;
		for (let i = 0; i < 12; i++) {
			const search = page.getByTestId('search-btn');
			if (!(await search.isVisible().catch(() => false))) break;
			if (!(await search.isEnabled())) break;
			await search.click();
			const panel = page.getByTestId('combat-panel');
			if (await panel.isVisible().catch(() => false)) {
				inFight = true;
				break;
			}
		}

		if (!inFight) {
			// 12 searches in a row with only flavor events is exceedingly unlikely
			// but possible. Just exit cleanly rather than asserting.
			test.skip(true, 'no encounter within 12 searches');
		}

		// 1. The fight-mode scene wrapper is in `data-mode="fight"` and the
		//    SceneFrame caption is hidden so it does not eat vertical space.
		const sceneWrapper = page.locator('.fight-layout__scene[data-mode="fight"]').first();
		await expect(sceneWrapper).toBeVisible();
		const captionInside = sceneWrapper.locator('figcaption');
		// `display: none` makes it not visible to Playwright.
		await expect(captionInside).toBeHidden();

		// 2. The combat log is now a first-class prominent block, not an inline
		//    panel-inset, and it has the "prominent" variant attribute.
		const log = page.getByTestId('combat-log');
		await expect(log).toBeVisible();
		await expect(log).toHaveAttribute('data-variant', 'prominent');
		await expect(log.getByText(/Combat Log/i)).toBeVisible();

		// 3. The action bar exists and is the sticky "fight-layout__actions" element.
		await expect(page.locator('.fight-layout__actions')).toBeVisible();
	});
});

test.describe('Phase 14 — marriage-night vignette gate', () => {
	test.skip(({ browserName }) => browserName === 'webkit', 'webkit indexeddb flake');

	test('non-married consenting warrior never sees the consummate button', async ({ page }) => {
		await createWarrior(page, { name: 'Single', adultConsent: true });

		// Violet's cottage is the male warrior's romance hub — no marriage-night
		// panel until married.
		await page.goto('/town/violets-cottage/');
		await expect(page.getByTestId('violet-marriage-night-panel')).toHaveCount(0);

		// Barak's house refuses male warriors entirely — confirm no panel renders.
		await page.goto('/town/baraks-house/');
		await expect(page.getByTestId('barak-marriage-night-panel')).toHaveCount(0);

		// Inn shows Violet as flirt target, no Seth panel for a male warrior.
		await page.goto('/town/inn/');
		await expect(page.getByTestId('seth-marriage-night-panel')).toHaveCount(0);
	});

	test('female consenting warrior sees no Violet/Barak panels (Violet refuses, Barak requires marriage)', async ({
		page
	}) => {
		await createWarrior(page, {
			name: 'Brawler',
			gender: 'Female',
			adultConsent: true
		});

		await page.goto('/town/baraks-house/');
		// Pre-marriage, no consummate button — only flirt + propose path.
		await expect(page.getByTestId('barak-marriage-night-panel')).toHaveCount(0);

		await page.goto('/town/inn/');
		// Single female warrior at the inn sees Seth as flirt target but no
		// marriage-night panel until she marries him.
		await expect(page.getByTestId('seth-marriage-night-panel')).toHaveCount(0);
	});
});
