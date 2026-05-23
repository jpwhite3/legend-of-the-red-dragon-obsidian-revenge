<script lang="ts">
	import type { SaveSlotMeta } from '$game/schema';

	type Props = {
		slot: SaveSlotMeta;
		variant?: 'load' | 'new';
		onpick: (slot: SaveSlotMeta) => void;
		ondelete?: (slot: SaveSlotMeta) => void;
	};

	let { slot, variant = 'load', onpick, ondelete }: Props = $props();

	const lastPlayed = $derived.by(() => {
		if (!slot.lastPlayedAt) return '';
		try {
			return new Date(slot.lastPlayedAt).toLocaleString();
		} catch {
			return '';
		}
	});
</script>

<div class="panel-inset flex items-center justify-between gap-3">
	<button
		type="button"
		class="flex flex-1 flex-col items-start gap-0.5 rounded text-left"
		onclick={() => onpick(slot)}
	>
		<span class="font-display flex items-center gap-2 text-base">
			<span class="text-[var(--color-fg-muted)] text-xs">Slot {slot.slotId + 1}</span>
			{#if slot.exists}
				<span class="text-[var(--color-fg)]">{slot.warriorName}</span>
			{:else if variant === 'new'}
				<span class="text-[var(--color-gold)]">+ New warrior</span>
			{:else}
				<span class="text-[var(--color-fg-muted)] italic">empty</span>
			{/if}
		</span>
		{#if slot.exists}
			<span class="text-[var(--color-fg-soft)] text-xs">
				Lvl {slot.level}
				{slot.className} &middot; Day {slot.day}
				{#if slot.dragonKills && slot.dragonKills > 0}
					&middot; {slot.dragonKills} dragon{slot.dragonKills > 1 ? 's' : ''} slain
				{/if}
			</span>
			{#if lastPlayed}
				<span class="text-[var(--color-fg-muted)] text-xs">{lastPlayed}</span>
			{/if}
		{/if}
	</button>

	{#if slot.exists && ondelete}
		<button
			type="button"
			class="btn btn-ghost h-9 min-h-9 px-2 text-xs text-[var(--color-fg-muted)] hover:text-[var(--color-danger)]"
			aria-label="Delete slot {slot.slotId + 1}"
			onclick={() => ondelete(slot)}
		>
			Delete
		</button>
	{/if}
</div>
