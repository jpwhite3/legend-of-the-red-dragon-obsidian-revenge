/**
 * Tiny presentation helpers shared across UI surfaces.
 *
 * Use {@link formatGold} to render gold values with locale-correct grouping
 * (e.g. `1,234`). Keeps gold readouts consistent between bank, healer, inn,
 * stats, shops, and the title screen.
 */

const GOLD_FORMATTER = new Intl.NumberFormat('en-US');

/** Format a gold value with thousand separators. */
export function formatGold(n: number): string {
	return GOLD_FORMATTER.format(n);
}
