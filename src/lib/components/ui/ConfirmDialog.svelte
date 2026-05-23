<script lang="ts">
	/**
	 * Parchment-styled confirmation dialog used in place of the browser's
	 * native `confirm()` for destructive actions like slot deletion and
	 * Hall-of-Fame wipes. Keep both the visual language (panel + medieval
	 * heading) and the keyboard ergonomics (Esc cancels, Enter confirms,
	 * focus-trap not implemented — small surface, both buttons reachable
	 * via Tab) consistent across surfaces.
	 *
	 * Usage:
	 *
	 *   <ConfirmDialog
	 *     open={showConfirm}
	 *     title="Wipe the slate?"
	 *     message="Every Hall of Fame entry will be erased. This cannot be undone."
	 *     confirmLabel="Wipe the slate"
	 *     destructive
	 *     onconfirm={handleConfirm}
	 *     oncancel={() => (showConfirm = false)}
	 *   />
	 */

	type Props = {
		open: boolean;
		title: string;
		message: string;
		confirmLabel?: string;
		cancelLabel?: string;
		destructive?: boolean;
		onconfirm: () => void;
		oncancel: () => void;
	};

	let {
		open,
		title,
		message,
		confirmLabel = 'Confirm',
		cancelLabel = 'Cancel',
		destructive = false,
		onconfirm,
		oncancel
	}: Props = $props();

	function handleKey(e: KeyboardEvent): void {
		if (!open) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			oncancel();
		} else if (e.key === 'Enter') {
			e.preventDefault();
			onconfirm();
		}
	}
</script>

<svelte:window onkeydown={handleKey} />

{#if open}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
		role="dialog"
		aria-modal="true"
		aria-labelledby="confirm-dialog-title"
	>
		<button
			type="button"
			class="absolute inset-0 cursor-default"
			aria-label="Cancel"
			onclick={oncancel}
		></button>
		<div class="panel relative max-w-md space-y-3">
			<h3
				id="confirm-dialog-title"
				class="font-display tracking-wider text-[var(--color-gold)]"
			>
				{title}
			</h3>
			<p class="text-[var(--color-fg-soft)] text-sm">{message}</p>
			<div class="flex justify-end gap-2">
				<button type="button" class="btn" onclick={oncancel}>{cancelLabel}</button>
				<button
					type="button"
					class="btn"
					class:btn-danger={destructive}
					class:btn-primary={!destructive}
					onclick={onconfirm}
				>
					{confirmLabel}
				</button>
			</div>
		</div>
	</div>
{/if}
