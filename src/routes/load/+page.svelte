<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import SlotCard from '$components/ui/SlotCard.svelte';
	import ConfirmDialog from '$components/ui/ConfirmDialog.svelte';
	import { game } from '$game/stores/game.svelte';
	import { listSlots } from '$game/save';
	import type { SaveSlotMeta } from '$game/schema';

	let slots = $state<SaveSlotMeta[]>([]);
	let loading = $state(true);
	let errorMessage = $state<string | null>(null);
	let pendingDelete = $state<SaveSlotMeta | null>(null);

	async function refresh() {
		slots = await listSlots();
	}

	onMount(async () => {
		try {
			await refresh();
		} catch (err) {
			errorMessage = err instanceof Error ? err.message : String(err);
		} finally {
			loading = false;
		}
	});

	async function pick(slot: SaveSlotMeta) {
		if (!slot.exists) {
			await goto(`/create/?slot=${slot.slotId}`);
			return;
		}
		const ok = await game.load(slot.slotId);
		if (ok) await goto('/town/');
		else errorMessage = `Could not load slot ${slot.slotId + 1}: ${game.error ?? 'unknown error'}`;
	}

	function remove(slot: SaveSlotMeta) {
		pendingDelete = slot;
	}

	async function confirmDelete() {
		const slot = pendingDelete;
		pendingDelete = null;
		if (!slot) return;
		try {
			await game.deleteSlot(slot.slotId);
			await refresh();
		} catch (err) {
			errorMessage = err instanceof Error ? err.message : String(err);
		}
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<h2 class="font-display text-2xl text-[var(--color-gold)]">Choose a Warrior</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Continue a saved game, or claim an empty slot for a new warrior.
		</p>
	</header>

	{#if loading}
		<div class="panel-inset text-[var(--color-fg-muted)] text-center text-sm italic">
			Loading saves...
		</div>
	{:else if errorMessage}
		<div class="panel border-[var(--color-danger)] text-sm">
			<strong>Could not read save data.</strong>
			<p class="text-[var(--color-fg-soft)] mt-1">{errorMessage}</p>
		</div>
	{:else}
		<ul class="space-y-2">
			{#each slots as slot (slot.slotId)}
				<li>
					<SlotCard {slot} variant="new" onpick={pick} ondelete={remove} />
				</li>
			{/each}
		</ul>
	{/if}

	<a class="btn btn-ghost" href="/">Back</a>

	<ConfirmDialog
		open={pendingDelete !== null}
		title="Delete this save?"
		message={pendingDelete
			? `Delete ${pendingDelete.warriorName} (slot ${pendingDelete.slotId + 1})? This cannot be undone.`
			: ''}
		confirmLabel="Delete"
		destructive
		onconfirm={confirmDelete}
		oncancel={() => (pendingDelete = null)}
	/>
</section>
