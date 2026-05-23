<script lang="ts">
	import { BankScene, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import {
		BANK_INTEREST_CAP,
		BANK_INTEREST_MAX_PCT,
		BANK_INTEREST_MIN_PCT,
		BANK_INTEREST_TURN_GATE
	} from '$game/constants';
	import { formatGold } from '$lib/util/fmt';
	import { onMount } from 'svelte';

	type Toast = { kind: 'ok' | 'err' | 'info'; text: string };

	let toast = $state<Toast | null>(null);
	// `bind:value` on a `type="number"` input coerces to `number | null`
	// (null when the field is blank). We treat null as "the whole balance".
	let depositAmount = $state<number | null>(null);
	let withdrawAmount = $state<number | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	const view = $derived(game.bankView);
	const turnsLeft = $derived(game.state?.daily.turns ?? 0);
	const willEarnInterest = $derived(
		view !== null &&
			view.balance > 0 &&
			view.balance < BANK_INTEREST_CAP &&
			turnsLeft <= BANK_INTEREST_TURN_GATE
	);

	function showToast(kind: Toast['kind'], text: string): void {
		toast = { kind, text };
	}

	function deposit(): void {
		if (!view) return;
		const amount = normalize(depositAmount);
		if (amount === null) {
			showToast('err', 'Enter a positive number, or leave blank to deposit everything.');
			return;
		}
		const r = game.deposit(amount);
		if (!r.ok) {
			showToast('err', r.reason === 'no-gold' ? 'You have no gold to deposit.' : 'Invalid amount.');
			return;
		}
		depositAmount = null;
		showToast('ok', `Deposited ${formatGold(r.moved)} gold.`);
	}

	function withdraw(): void {
		if (!view) return;
		const amount = normalize(withdrawAmount);
		if (amount === null) {
			showToast('err', 'Enter a positive number, or leave blank to withdraw everything.');
			return;
		}
		const r = game.withdraw(amount);
		if (!r.ok) {
			showToast('err', r.reason === 'no-balance' ? 'Your balance is empty.' : 'Invalid amount.');
			return;
		}
		withdrawAmount = null;
		showToast('ok', `Withdrew ${formatGold(r.moved)} gold.`);
	}

	/** Normalize a `bind:value` from a `type="number"` input. Blank/null → 0. */
	function normalize(raw: number | null | undefined): number | null {
		if (raw === null || raw === undefined) return 0;
		if (!Number.isFinite(raw) || raw < 0) return null;
		return Math.floor(raw);
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Market Street
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Tradeway Bank</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			A vault, a stern teller, and the smell of old parchment.
		</p>
	</header>

	<SceneFrame
		title="The Tradeway Bank"
		caption="A great wheel-locked vault stands behind the counter."
	>
		<BankScene />
	</SceneFrame>

	{#if !view || !game.state}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else}
		<div class="grid gap-3 sm:grid-cols-2">
			<div class="panel space-y-1">
				<h3 class="font-display text-sm tracking-wider text-[var(--color-gold)]">On hand</h3>
				<p class="font-mono text-2xl">{formatGold(view.gold)}</p>
				<p class="text-[var(--color-fg-muted)] text-xs">gold in your purse</p>
			</div>
			<div class="panel space-y-1">
				<h3 class="font-display text-sm tracking-wider text-[var(--color-gold)]">In the vault</h3>
				<p class="font-mono text-2xl" class:text-[var(--color-blood)]={view.balance < 0}>
					{formatGold(view.balance)}
				</p>
				<p class="text-[var(--color-fg-muted)] text-xs">
					{view.balance < 0 ? 'overdrawn debt' : 'gold on deposit'}
				</p>
			</div>
		</div>

		<div class="panel space-y-2 text-sm">
			<h3 class="font-display tracking-wider text-[var(--color-gold)]">Today's terms</h3>
			<p class="text-[var(--color-fg-soft)]">
				Tomorrow's rate will fall between
				<span class="font-mono">{BANK_INTEREST_MIN_PCT}%</span> and
				<span class="font-mono">{BANK_INTEREST_MAX_PCT}%</span>.
			</p>
			{#if !willEarnInterest}
				<p class="text-[var(--color-fg-muted)] italic">
					{#if view.balance >= BANK_INTEREST_CAP}
						No interest will accrue: balances at or above {formatGold(BANK_INTEREST_CAP)} gold cap
						out.
					{:else if view.balance <= 0}
						No interest will accrue on an empty or overdrawn account.
					{:else}
						No interest unless you spend down to {BANK_INTEREST_TURN_GATE} or fewer forest turns today.
					{/if}
				</p>
			{:else}
				<p class="text-[var(--color-success)]">You qualify for interest tomorrow at sundown.</p>
			{/if}
			<p class="text-[var(--color-fg-muted)] text-xs">
				Bank-paid services charge a 5% transaction fee on top of the listed price.
			</p>
		</div>

		<div class="grid gap-3 md:grid-cols-2">
			<form
				class="panel space-y-2"
				onsubmit={(e) => {
					e.preventDefault();
					deposit();
				}}
			>
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">Deposit</h3>
				<label class="block text-sm">
					<span class="sr-only">Amount to deposit</span>
					<input
						type="number"
						min="0"
						step="1"
						inputmode="numeric"
						placeholder="Blank = deposit everything"
						bind:value={depositAmount}
						class="bg-[var(--color-bg-sunken)] border-[var(--color-border-soft)] focus:ring-[var(--color-gold)] mt-1 w-full rounded border px-2 py-1 font-mono focus:ring-1 focus:outline-none"
					/>
				</label>
				<button class="btn btn-primary w-full" type="submit" disabled={view.gold <= 0}>
					Deposit
				</button>
			</form>

			<form
				class="panel space-y-2"
				onsubmit={(e) => {
					e.preventDefault();
					withdraw();
				}}
			>
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">Withdraw</h3>
				<label class="block text-sm">
					<span class="sr-only">Amount to withdraw</span>
					<input
						type="number"
						min="0"
						step="1"
						inputmode="numeric"
						placeholder="Blank = withdraw everything"
						bind:value={withdrawAmount}
						class="bg-[var(--color-bg-sunken)] border-[var(--color-border-soft)] focus:ring-[var(--color-gold)] mt-1 w-full rounded border px-2 py-1 font-mono focus:ring-1 focus:outline-none"
					/>
				</label>
				<button class="btn w-full" type="submit" disabled={view.balance <= 0}>Withdraw</button>
			</form>
		</div>

		{#if toast}
			<p
				class="text-sm"
				class:text-[var(--color-success)]={toast.kind === 'ok'}
				class:text-[var(--color-blood)]={toast.kind === 'err'}
				class:text-[var(--color-fg-muted)]={toast.kind === 'info'}
				role="status"
			>
				{toast.text}
			</p>
		{/if}

		<a href="/town/" class="btn">Return to Town</a>
	{/if}
</section>
