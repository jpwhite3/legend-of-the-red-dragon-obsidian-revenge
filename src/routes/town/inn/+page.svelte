<script lang="ts">
	import HpBar from '$components/ui/HpBar.svelte';
	import { InnScene, MarriageNight, OutcomeArt, Portrait, SceneFrame } from '$lib/components/art';
	import { game } from '$game/stores/game.svelte';
	import { isMatureUnlocked, settings } from '$game/stores/settings.svelte';
	import type { FlirtTarget } from '$game/engine/inn';
	import { formatGold } from '$lib/util/fmt';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	type Toast = { kind: 'ok' | 'err' | 'info'; text: string };

	let toast = $state<Toast | null>(null);
	let lastVignette = $state<{ spouse: 'seth'; setup: string; close: string } | null>(null);

	onMount(async () => {
		if (!game.hasWarrior) await game.resumeLastPlayed();
	});

	async function sleepNow(): Promise<void> {
		game.advanceDay();
		await goto('/town/');
	}

	const player = $derived(game.state?.player ?? null);
	const daily = $derived(game.state?.daily ?? null);
	const romance = $derived(game.state?.romance ?? null);
	const quote = $derived(game.innQuote());
	const flirtTarget = $derived<FlirtTarget | null>(
		player?.gender === 'Male' ? 'violet' : player?.gender === 'Female' ? 'seth' : null
	);
	const flirtName = $derived(
		flirtTarget === 'violet' ? 'Violet' : flirtTarget === 'seth' ? 'Seth Able' : null
	);
	const alreadyFlirted = $derived(
		flirtTarget && daily ? daily.flirtedToday.includes(flirtTarget) : false
	);
	const sethBuff = $derived(player?.buffs.find((b) => b.source === 'seth-song'));
	const matureUnlocked = $derived(isMatureUnlocked(game.state ?? undefined, settings));
	const marriedToSeth = $derived(!!romance?.married && romance.spouse === 'seth');
	const sethConsummatedToday = $derived(game.state?.daily.laidToday.includes('seth') ?? false);
	const canConsummateSeth = $derived(matureUnlocked && marriedToSeth && !sethConsummatedToday);
	// Inn art reflects the night's progress. Once you've rented a room the
	// common-room thins out; before then we cycle between busy and settled
	// based on whether you've already had Seth's song / a drink.
	const innStage = $derived<'busy' | 'settled' | 'retired'>(
		daily?.innRented
			? 'retired'
			: daily?.sethSongUsed || daily?.bartenderDrinkUsed
				? 'settled'
				: 'busy'
	);
	const sceneCaption = $derived(
		innStage === 'retired'
			? 'The hearth burns low. The boards above your room creak as you settle in.'
			: innStage === 'settled'
				? 'A fire crackles low. Tankards clink less often, the bard tunes his last song.'
				: 'A fire crackles. Tankards clink. A bard tunes his lute.'
	);

	function rent(from: 'gold' | 'bank'): void {
		const r = game.rentInnRoom(from);
		if (!r.ok) {
			if (r.reason === 'already-rented') showToast('info', 'You already rented a room today.');
			else if (r.reason === 'not-enough-gold')
				showToast('err', `You need ${r.cost} gold on hand for that room.`);
			else if (r.reason === 'not-enough-bank')
				showToast('err', `You need ${r.cost} gold in the bank for that room.`);
			return;
		}
		showToast('ok', `You sleep soundly. HP restored.`);
	}

	function buyDrink(): void {
		const r = game.buyBartenderDrink();
		if (!r.ok) {
			if (r.reason === 'already-served')
				showToast('info', 'Cedrik already poured your daily round.');
			else if (r.reason === 'not-enough-gold')
				showToast('err', `You need ${r.cost} gold for a drink.`);
			return;
		}
		showToast('ok', `Cedrik draws a foaming ale. (-${r.cost} gold, +${r.charmDelta} charm.)`);
	}

	function buyTip(): void {
		const r = game.buyBartenderTip();
		if (!r.ok) {
			if (r.reason === 'already-served')
				showToast('info', 'Cedrik has shared all the gossip he\u2019ll part with today.');
			else if (r.reason === 'not-enough-gold')
				showToast('err', `Cedrik wants ${r.cost} gold for a tip.`);
			return;
		}
		showToast('info', r.tip);
	}

	function listenToSong(): void {
		const r = game.listenToSeth();
		if (!r.ok) {
			showToast('info', 'Seth Able has already played his song for the day.');
			return;
		}
		const parts: string[] = [];
		if (r.atkDelta) parts.push(`+${r.atkDelta} attack`);
		if (r.defDelta) parts.push(`+${r.defDelta} defense`);
		if (r.maxHpDelta) parts.push(`+${r.maxHpDelta} max HP`);
		showToast('ok', `${r.label}: ${parts.join(', ')} until dawn.`);
	}

	function flirtNow(): void {
		if (!flirtTarget) return;
		const r = game.flirt(flirtTarget);
		if (!r.ok) {
			if (r.reason === 'already-flirted-today')
				showToast('info', `You've already turned ${flirtName}'s head today.`);
			else if (r.reason === 'already-married-elsewhere')
				showToast('err', 'Your spouse would not approve.');
			else if (r.reason === 'wrong-gender') showToast('err', 'They have eyes only for the other.');
			return;
		}
		if (r.stage === 'married') {
			showToast('info', `You and your spouse share a quiet moment.`);
		} else {
			showToast('ok', `${flirtName} blushes. (+${r.charmDelta} charm.)`);
		}
	}

	function proposeNow(): void {
		if (!flirtTarget) return;
		const r = game.propose(flirtTarget);
		if (!r.ok) {
			if (r.reason === 'not-enough-charm')
				showToast('err', `You need ${r.needCharm} charm before they'd consider it.`);
			else if (r.reason === 'already-married') showToast('info', 'You are already wed.');
			else if (r.reason === 'wrong-gender') showToast('err', 'They have eyes elsewhere.');
			return;
		}
		showToast('ok', `${flirtName} accepts! You are wed.`);
	}

	function showToast(kind: Toast['kind'], text: string): void {
		toast = { kind, text };
	}

	function consummateSeth(): void {
		lastVignette = null;
		const r = game.consummateMarriage(matureUnlocked);
		if (!r.ok) {
			if (r.reason === 'already-used-today')
				showToast('info', 'You have already spent the night with him today.');
			else if (r.reason === 'consent-required')
				showToast('err', 'Mature content is disabled in Settings.');
			else if (r.reason === 'not-married') showToast('err', 'A vow comes first.');
			else showToast('err', "You're in no shape for that.");
			return;
		}
		if (r.spouse !== 'seth') return;
		const setup = r.events[0]?.text ?? '';
		const close = r.events[1]?.text ?? '';
		lastVignette = { spouse: 'seth', setup, close };
		showToast('ok', '+2 charm, full HP, +1 forest turn at dawn.');
	}
</script>

<section class="space-y-4">
	<header class="space-y-1">
		<p class="font-display text-xs tracking-[0.3em] text-[var(--color-fg-muted)] uppercase">
			Tavern Street
		</p>
		<h2 class="font-display text-2xl text-[var(--color-gold)]">The Slumbering Hare Inn</h2>
		<p class="text-[var(--color-fg-soft)] text-sm italic">
			Lute song, hearth-smoke, and a barkeep with answers.
		</p>
	</header>

	<SceneFrame title="The Slumbering Hare" caption={sceneCaption}>
		<InnScene stage={innStage} />
	</SceneFrame>

	{#if !player || !daily || !quote || !game.state}
		<div class="panel">
			<p class="text-[var(--color-fg-muted)] text-sm italic">
				No warrior is loaded. <a href="/load/" class="underline">Pick a warrior</a> first.
			</p>
		</div>
	{:else}
		<div class="panel space-y-2">
			<HpBar current={player.hp} max={player.maxHp} label="Travel-worn" variant="player" />
			<div class="text-[var(--color-fg-soft)] flex flex-wrap gap-x-4 gap-y-1 text-sm">
				<span>Gold: <span class="font-mono">{formatGold(player.gold)}</span></span>
				<span>Bank: <span class="font-mono">{formatGold(player.bank)}</span></span>
			</div>
		</div>

		<div class="panel space-y-3">
			<h3 class="font-display tracking-wider text-[var(--color-gold)]">A room for the night</h3>
			{#if daily.innRented}
				<p class="text-[var(--color-success)] text-sm">
					Your key is upstairs already. Sleep until dawn whenever you are ready.
				</p>
				<button class="btn btn-primary" onclick={sleepNow}>Sleep until dawn</button>
			{:else}
				<p class="text-[var(--color-fg-soft)] text-sm">
					"<em
						>It will cost <span class="font-mono">{formatGold(quote.gold)}</span> gold for the night,</em
					>"
					says the barkeep, polishing a stein. He notes your purse and adds, "<em
						>or
						<span class="font-mono">{formatGold(quote.bank)}</span> direct from the bank — that includes
						a small transaction fee.</em
					>"
				</p>
				<div class="grid gap-2 sm:grid-cols-2">
					<button
						class="btn btn-primary"
						onclick={() => rent('gold')}
						disabled={player.gold < quote.gold}
					>
						Pay {formatGold(quote.gold)} gold (purse)
					</button>
					<button class="btn" onclick={() => rent('bank')} disabled={player.bank < quote.bank}>
						Pay {formatGold(quote.bank)} gold (bank)
					</button>
				</div>
			{/if}
		</div>

		<div class="panel space-y-3" data-testid="inn-bartender">
			<header class="flex items-center gap-3">
				<div class="h-16 w-16 shrink-0">
					<Portrait who="Cedrik" />
				</div>
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">Cedrik the bartender</h3>
			</header>
			<p class="text-[var(--color-fg-soft)] text-sm">
				A weathered man behind the bar, polishing a stein with the patience of a man who has heard
				it all.
			</p>
			<div class="grid gap-2 sm:grid-cols-2">
				<button
					class="btn"
					onclick={buyDrink}
					disabled={daily.bartenderDrinkUsed || player.gold < game.bartenderDrinkCost}
				>
					Buy a drink ({game.bartenderDrinkCost}g · +1 charm)
				</button>
				<button
					class="btn"
					onclick={buyTip}
					disabled={daily.bartenderTipUsed || player.gold < game.bartenderTipCost}
				>
					Pay for a tip ({game.bartenderTipCost}g)
				</button>
			</div>
		</div>

		<div class="panel space-y-3" data-testid="inn-seth">
			<header class="flex items-center gap-3">
				<div class="h-16 w-16 shrink-0">
					<Portrait who="Seth Able" />
				</div>
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">Seth Able, the bard</h3>
			</header>
			{#if sethBuff}
				<p class="text-[var(--color-success)] text-sm">
					Seth has already played for you today. You feel his
					<span class="font-mono">{sethBuff.label}</span> humming at your edge.
				</p>
			{:else if daily.sethSongUsed}
				<p class="text-[var(--color-fg-muted)] text-sm italic">
					Seth nods knowingly — he's already played for you today.
				</p>
			{:else}
				<p class="text-[var(--color-fg-soft)] text-sm">
					He notices you and lifts his lute. "A short ballad? On the house, friend."
				</p>
				<button class="btn btn-primary" onclick={listenToSong} data-testid="listen-seth">
					Listen to Seth's song
				</button>
			{/if}
		</div>

		{#if flirtTarget && flirtName}
			<div class="panel space-y-3" data-testid="inn-flirt">
				<h3 class="font-display tracking-wider text-[var(--color-gold)]">
					{flirtName}
				</h3>
				{#if romance?.married && romance.spouse === flirtTarget}
					{#if flirtTarget === 'violet'}
						<OutcomeArt
							id="outcome-marriage-violet"
							alt="The warrior and Violet on the cottage porch at golden hour"
						/>
					{/if}
					<p class="text-[var(--color-success)] text-sm">
						{flirtName} smiles across the room — your spouse, your equal.
					</p>
					{#if flirtTarget === 'seth' && matureUnlocked}
						<div data-testid="seth-marriage-night-panel">
							<p class="text-[var(--color-fg-muted)] text-xs italic">
								Take a room upstairs together — +2 charm, full HP, and an extra forest turn at
								dawn. Once per day.
							</p>
							<button
								class="btn btn-primary mt-2 w-full"
								onclick={consummateSeth}
								disabled={!canConsummateSeth}
								data-testid="seth-consummate-btn"
							>
								{sethConsummatedToday ? 'Already, today' : 'Stay the night together'}
							</button>
						</div>
					{/if}
				{:else}
					<p class="text-[var(--color-fg-soft)] text-sm">
						{flirtName} catches your eye over the crowd.
					</p>
					<div class="grid gap-2 sm:grid-cols-2">
						<button class="btn" onclick={flirtNow} disabled={alreadyFlirted}>
							Flirt {alreadyFlirted ? '(done today)' : ''}
						</button>
						<button
							class="btn btn-primary"
							onclick={proposeNow}
							disabled={(player.charm ?? 0) < 20 || romance?.married}
							title={(player.charm ?? 0) < 20 ? `Need 20 charm (you have ${player.charm}).` : ''}
						>
							Propose marriage
						</button>
					</div>
				{/if}
			</div>
		{/if}

		{#if lastVignette}
			<MarriageNight
				spouse={lastVignette.spouse}
				setup={lastVignette.setup}
				close={lastVignette.close}
			/>
		{/if}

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
