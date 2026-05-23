<script lang="ts">
	import { onMount } from 'svelte';
	import { settings } from '$game/stores/settings.svelte';
	import { game } from '$game/stores/game.svelte';
	import { browser } from '$app/environment';

	onMount(async () => {
		settings.hydrate();
		// On a direct/refreshed navigation the in-memory game store is empty, so
		// `meta.adultConsent` can't be read and we'd mis-render the mature-content
		// gate copy. Restore the most-recent warrior the same way every other
		// route does.
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const adultConsented = $derived(game.state?.meta.adultConsent === true);

	let importTextarea = $state('');
	let importStatus = $state<'idle' | 'ok' | 'error'>('idle');
	let importMessage = $state('');

	function downloadExport() {
		try {
			const json = game.exportJson();
			const blob = new Blob([json], { type: 'application/json' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `lord-save-${Date.now()}.json`;
			a.click();
			URL.revokeObjectURL(url);
		} catch (err) {
			importMessage = err instanceof Error ? err.message : String(err);
			importStatus = 'error';
		}
	}

	async function importFromTextarea() {
		try {
			const slot = game.slotId ?? 0;
			await game.importJson(slot, importTextarea);
			importStatus = 'ok';
			importMessage = 'Imported successfully.';
			importTextarea = '';
		} catch (err) {
			importStatus = 'error';
			importMessage = err instanceof Error ? err.message : String(err);
		}
	}
</script>

<section class="space-y-4">
	<header>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">Preferences</h2>
	</header>

	<div class="panel space-y-4">
		<fieldset class="space-y-2">
			<legend class="font-display text-sm tracking-wider text-[var(--color-gold)]">
				Visual Style
			</legend>
			<label class="flex items-center gap-3">
				<input
					type="radio"
					name="theme"
					checked={settings.theme === 'parchment'}
					onchange={() => (settings.theme = 'parchment')}
				/>
				<span>Parchment (default)</span>
			</label>
			<label class="flex items-center gap-3">
				<input
					type="radio"
					name="theme"
					checked={settings.theme === 'parchment-light'}
					onchange={() => (settings.theme = 'parchment-light')}
				/>
				<span>Parchment, daylight</span>
			</label>
			<label class="flex items-center gap-3">
				<input
					type="radio"
					name="theme"
					checked={settings.theme === 'crt'}
					onchange={() => (settings.theme = 'crt')}
				/>
				<span>CRT terminal (BBS nostalgia)</span>
			</label>
		</fieldset>

		<hr class="border-[var(--color-border-soft)]" />

		<label class="flex items-center justify-between gap-3" class:opacity-50={!adultConsented}>
			<span>
				Mature content
				<span class="text-[var(--color-fg-muted)] block text-xs">
					{#if adultConsented}
						Adult flirts, fade-to-black marriage scenes, and the Cavern Women sub-area.
						Toggle off any time to hide mature content for this session.
					{:else if game.hasWarrior}
						This warrior was created without mature content. To enable it, start a new
						warrior in another slot and check the 18+ box at creation.
					{:else}
						Load or create a warrior with the 18+ option enabled to unlock mature content.
					{/if}
				</span>
			</span>
			<input
				type="checkbox"
				checked={settings.matureContent && adultConsented}
				disabled={!adultConsented}
				onchange={(e) => (settings.matureContent = e.currentTarget.checked)}
				data-testid="mature-content-toggle"
			/>
		</label>

		<label class="flex items-center justify-between gap-3">
			<span>Reduce motion</span>
			<input
				type="checkbox"
				checked={settings.reduceMotion}
				onchange={(e) => (settings.reduceMotion = e.currentTarget.checked)}
			/>
		</label>

		<label class="flex items-center justify-between gap-3">
			<span>Audio</span>
			<input
				type="checkbox"
				checked={settings.audio}
				onchange={(e) => (settings.audio = e.currentTarget.checked)}
			/>
		</label>
	</div>

	<div class="panel space-y-3">
		<h3 class="font-display text-base text-[var(--color-gold)]">Save data</h3>

		{#if game.hasWarrior}
			<div class="text-[var(--color-fg-soft)] text-sm">
				Currently loaded: <span class="text-[var(--color-fg)]">{game.state?.player.name}</span>,
				level {game.state?.player.level}, day {game.state?.daily.day}.
			</div>
			<div class="flex flex-wrap gap-2">
				<button class="btn" onclick={downloadExport}>Export to JSON</button>
				<button
					class="btn"
					onclick={() => browser && void game.flushSave()}
					disabled={game.status === 'saving'}
				>
					Save now
				</button>
			</div>
		{:else}
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior loaded. Begin or continue a game to enable export.
			</p>
		{/if}

		<details class="text-sm">
			<summary class="cursor-pointer text-[var(--color-fg-soft)]">Import from JSON</summary>
			<div class="mt-2 space-y-2">
				<textarea
					bind:value={importTextarea}
					rows="6"
					class="panel-inset font-mono w-full text-xs"
					placeholder="Paste a previously-exported lord-save JSON here."
				></textarea>
				<div class="flex items-center gap-2">
					<button
						class="btn"
						onclick={importFromTextarea}
						disabled={importTextarea.trim().length === 0}
					>
						Import
					</button>
					{#if importStatus === 'ok'}
						<span class="text-sm text-[color:var(--color-success)]">{importMessage}</span>
					{:else if importStatus === 'error'}
						<span class="text-sm text-[color:var(--color-danger)]">{importMessage}</span>
					{/if}
				</div>
			</div>
		</details>
	</div>

	<a class="btn" href="/">Back</a>
</section>
