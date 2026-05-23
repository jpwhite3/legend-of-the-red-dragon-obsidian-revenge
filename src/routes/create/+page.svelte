<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { game } from '$game/stores/game.svelte';
	import { listSlots } from '$game/save';
	import {
		CLASSES,
		GENDERS,
		RACES,
		type ClassName,
		type Gender,
		type RaceName
	} from '$game/constants';
	import type { SaveSlotMeta } from '$game/schema';
	import { settings } from '$game/stores/settings.svelte';
	import { onMount } from 'svelte';

	const slotRaw = $derived(page.url.searchParams.get('slot'));
	const slotParam = $derived(slotRaw === null ? NaN : Number.parseInt(slotRaw, 10));
	const targetSlot = $derived(Number.isFinite(slotParam) ? slotParam : 0);

	let warriorName = $state('');
	let gender = $state<Gender>('Male');
	let race = $state<RaceName>('Human');
	let className = $state<ClassName>('Death Knight');
	let busy = $state(false);
	let error = $state<string | null>(null);
	let existing = $state<SaveSlotMeta | null>(null);
	let acknowledgedOverwrite = $state(false);
	let confirmedAge = $state(false);
	let optedInAdult = $state(false);

	const nameValid = $derived(warriorName.trim().length >= 2 && warriorName.trim().length <= 24);
	const adultConsent = $derived(confirmedAge && optedInAdult);

	onMount(async () => {
		// If the user arrived at /create/ without specifying which slot to write
		// into, route them through the slot picker instead of silently stomping
		// on slot 0.
		if (slotRaw === null) {
			await goto('/load/');
			return;
		}
		try {
			const slots = await listSlots();
			const slot = slots[targetSlot];
			if (slot?.exists) existing = slot;
		} catch {
			// Listing slots is a nice-to-have; failure shouldn't block creation.
		}
	});

	async function begin() {
		if (!nameValid || busy) return;
		if (existing && !acknowledgedOverwrite) return;
		busy = true;
		error = null;
		try {
			await game.createNew(targetSlot, {
				name: warriorName.trim(),
				gender,
				race,
				className,
				adultConsent
			});
			// Opting in at creation should *actually* unlock mature content for
			// this session — otherwise the player has to detour through Settings
			// to flip the runtime toggle on after the warrior is born. Settings
			// keeps the per-session override; this just primes it to match the
			// player's intent at character-creation time.
			if (adultConsent) settings.matureContent = true;
			await goto('/town/');
		} catch (err) {
			error = err instanceof Error ? err.message : String(err);
			busy = false;
		}
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<h2 class="font-display text-2xl text-[var(--color-gold)]">A New Warrior</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			You stand at the gates of Tradeway. The road behind you is dust. Choose your shape and step
			through.
		</p>
		<p class="text-[var(--color-fg-muted)] text-xs">
			Saving to slot {targetSlot + 1}.
		</p>
	</header>

	<form class="panel space-y-4" onsubmit={(e) => (e.preventDefault(), begin())}>
		<label class="block space-y-1">
			<span class="font-display text-sm tracking-wider text-[var(--color-gold)]">Name</span>
			<input
				type="text"
				bind:value={warriorName}
				maxlength="24"
				class="panel-inset font-display w-full text-base"
				placeholder="Aragorn"
				required
				autocomplete="off"
			/>
			{#if warriorName.length > 0 && !nameValid}
				<span class="text-xs text-[var(--color-danger)]"> 2-24 characters required. </span>
			{/if}
		</label>

		<fieldset class="space-y-2">
			<legend class="font-display text-sm tracking-wider text-[var(--color-gold)]">Gender</legend>
			<div class="flex flex-wrap gap-2">
				{#each GENDERS as g}
					<button
						type="button"
						class="btn"
						class:btn-primary={gender === g}
						onclick={() => (gender = g)}
					>
						{g}
					</button>
				{/each}
			</div>
		</fieldset>

		<fieldset class="space-y-2">
			<legend class="font-display text-sm tracking-wider text-[var(--color-gold)]">Race</legend>
			<div class="flex flex-wrap gap-2">
				{#each RACES as r}
					<button
						type="button"
						class="btn"
						class:btn-primary={race === r}
						onclick={() => (race = r)}
					>
						{r}
					</button>
				{/each}
			</div>
		</fieldset>

		<fieldset class="space-y-2">
			<legend class="font-display text-sm tracking-wider text-[var(--color-gold)]">Class</legend>
			<div class="space-y-2">
				{#each CLASSES as c}
					<button
						type="button"
						class="panel-inset hover:bg-[color-mix(in_srgb,var(--color-bg-raised)_60%,transparent)] flex w-full items-center justify-between text-left"
						class:ring-2={className === c}
						class:ring-[var(--color-gold)]={className === c}
						onclick={() => (className = c)}
					>
						<span class="font-display text-base">{c}</span>
						<span class="text-[var(--color-fg-muted)] text-xs">
							{#if c === 'Death Knight'}Brutal melee, devastating death-strikes{/if}
							{#if c === 'Mystical'}Channels arcane fury, drains foes{/if}
							{#if c === 'Thieving'}Pickpockets in town, vanishes in combat{/if}
						</span>
					</button>
				{/each}
			</div>
		</fieldset>

		<fieldset class="space-y-2">
			<legend class="font-display text-sm tracking-wider text-[var(--color-gold)]">
				Mature Content (optional)
			</legend>
			<p class="text-[var(--color-fg-muted)] text-xs italic">
				This setting is locked to this warrior. To enable mature content later, you must create
				a new warrior.
			</p>
			<label class="flex items-start gap-2 text-sm">
				<input
					type="checkbox"
					class="mt-1"
					bind:checked={confirmedAge}
					data-testid="age-confirm-checkbox"
				/>
				<span>I confirm I am 18 years or older.</span>
			</label>
			<label class="flex items-start gap-2 text-sm" class:opacity-50={!confirmedAge}>
				<input
					type="checkbox"
					class="mt-1"
					bind:checked={optedInAdult}
					disabled={!confirmedAge}
					data-testid="adult-content-checkbox"
				/>
				<span>
					Enable mature content for this warrior — adult flirts, the Cavern Women sub-area,
					and fade-to-black marriage scenes.
				</span>
			</label>
			{#if adultConsent}
				<p class="text-[var(--color-fg-soft)] text-xs" data-testid="adult-content-enabled-note">
					Mature content will be unlocked for this warrior. You can disable it any time in
					Settings.
				</p>
			{/if}
		</fieldset>

		{#if error}
			<p class="text-sm text-[var(--color-danger)]">{error}</p>
		{/if}

		{#if existing}
			<div class="panel-inset space-y-2 border-[var(--color-danger)]">
				<p class="text-sm text-[var(--color-danger)]">
					This slot already holds <strong>{existing.warriorName ?? 'an unnamed warrior'}</strong>
					{#if existing.level}(Lvl <span class="font-mono">{existing.level}</span>{#if existing.day}, Day
							<span class="font-mono">{existing.day}</span>{/if}){/if}.
					Beginning a new warrior will erase them.
				</p>
				<label class="flex items-center gap-2 text-sm">
					<input type="checkbox" bind:checked={acknowledgedOverwrite} />
					<span>I understand — overwrite this save.</span>
				</label>
			</div>
		{/if}

		<div class="flex gap-2">
			<button
				type="submit"
				class="btn btn-primary flex-1"
				disabled={!nameValid || busy || (existing !== null && !acknowledgedOverwrite)}
			>
				{busy ? 'Carving destiny...' : 'Begin'}
			</button>
			<a class="btn btn-ghost" href="/load/">Cancel</a>
		</div>
	</form>
</section>
