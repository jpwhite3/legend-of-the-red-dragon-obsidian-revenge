import { expect, test } from '@playwright/test';

/**
 * Phase 4 — exercise the search → fight → continue loop. We seed a warrior
 * via the create flow, then mash "Look for trouble" + "Attack" until either
 * a victory or defeat resolves. With 10 turns and bounded combat depth this
 * should reliably terminate.
 */
test.describe('forest combat loop', () => {
	test('player can search the forest and resolve at least one encounter', async ({ page }) => {
		// Skip on webkit — the headless browser segfaults intermittently in CI sandboxes.
		test.skip(test.info().project.name.includes('safari'), 'webkit instability');

		await page.goto('/load/');
		// Pick the first empty slot.
		await page.getByRole('button', { name: /Slot 1 \+ New warrior/i }).click();
		await expect(page).toHaveURL(/\/create/);

		await page.getByRole('textbox').first().fill('Tester');
		await page.getByRole('button', { name: 'Begin' }).click();
		await expect(page).toHaveURL(/\/town/);

		await page.getByRole('link', { name: /^Forest$/ }).click();
		// Both the sticky AppHeader h1 and the body h2 carry the title — scope
		// to <main> to avoid the strict-mode duplicate-match collision.
		await expect(
			page.getByRole('main').getByRole('heading', { name: /Whispering Woods/i })
		).toBeVisible();

		// Forest turns counter starts at 10.
		await expect(page.getByTestId('forest-turns')).toHaveText('10');

		// Loop until we resolve a fight (victory or defeat) or run out of turns.
		// Each iteration either fires an event (no combat) or starts a fight we
		// then attack-spam until resolved.
		for (let i = 0; i < 12; i++) {
			const search = page.getByTestId('search-btn');
			if (await search.isVisible().catch(() => false)) {
				const enabled = await search.isEnabled();
				if (!enabled) break;
				await search.click();
			}

			// If a combat panel appeared, attack until it goes away.
			const combatPanel = page.getByTestId('combat-panel');
			if (await combatPanel.isVisible().catch(() => false)) {
				for (let r = 0; r < 30; r++) {
					if (!(await combatPanel.isVisible().catch(() => false))) break;
					await page.getByTestId('attack-btn').click();
				}
			}

			// Acknowledge any resolution panel. Note: when the killing blow
			// is the player's final HP, the page jumps straight to the
			// graveyard-panel because `!isAlive` short-circuits the
			// resolution-panel branch — that's a valid terminal outcome too.
			const victory = page.getByTestId('victory-panel');
			const defeat = page.getByTestId('defeat-panel');
			const graveyard = page.getByTestId('graveyard-panel');
			if (await victory.isVisible().catch(() => false)) {
				await victory.getByRole('button', { name: /Continue/i }).click();
				await expect(victory).not.toBeVisible();
				return;
			}
			if (await defeat.isVisible().catch(() => false)) {
				await defeat.getByRole('button', { name: /graveyard/i }).click();
				await expect(defeat).not.toBeVisible();
				await expect(graveyard).toBeVisible();
				return;
			}
			if (await graveyard.isVisible().catch(() => false)) {
				return;
			}
		}
		// We made it through 12 iterations without a fight resolution — the
		// only legitimate way that happens is if all 12 searches turned up
		// the 15% event flavor text. Surface the combat log so the failure
		// is debuggable.
		const log = await page.getByTestId('combat-log').innerText();
		throw new Error(`No fight resolved after 12 searches. Log:\n${log}`);
	});
});
