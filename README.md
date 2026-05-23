# Legend of the Red Dragon

A modern, mobile-first web recreation of the classic BBS door game **Legend of the Red Dragon**, with an extended **Mate's Revenge** storyline.

This is a single-player Progressive Web App built with **SvelteKit 2 + Svelte 5 (runes)**, **TypeScript**, and **Tailwind v4**. It plays in any modern browser, works offline once installed, and stores saves locally in IndexedDB.

> Status: **Phases 1–14 complete + UX polish pass** — feature-complete LORD with the **Mate's Revenge** storyline, all five classic IGMs (Pawn Shop, Forest Outhouse, LORD Cavern + sub-areas including the Cavern Women, Violet's Cottage, Barak's House), a fight-screen layout overhaul that surfaces the combat log over the scene art, a per-warrior 18+ adult-content gate at character creation, fade-to-black marriage-night vignettes for Violet / Barak / Seth, a bespoke SVG art pass with **state-driven scene variants** (forest tone shifts with dragon kills, the Heartforge cools after the blade is forged, Violet's cottage cycles through four affection stages, the Town Square cycles dawn/day/dusk/night, the healer's hut goes grim when you're low on HP, the dragon caves dim once you've slain them, the stats page now has a class-driven heraldic banner), **progression-aware UI gating** (the Cavern tab and Dragon Cave tile hide until they're actually reachable; gendered romance tiles only show for the matching gender; the Outhouse / Quest tiles unlock as the player grows), optional audio, full PWA install flow, and offline-first service worker. Phases 15–17 (combat depth, endless-playability systems, factions + prestige) are scoped on the long-range roadmap below.

## Stack

- **SvelteKit 2** + **Svelte 5** with runes, statically built via `@sveltejs/adapter-static` (SPA mode)
- **TypeScript** strict
- **Tailwind v4** (CSS-first config in [src/app.css](src/app.css))
- **Zod** for runtime schema validation of save data and content tables
- **idb-keyval** for IndexedDB-backed saves
- **mdsvex** for in-game lore and dialog
- **Howler** for optional audio
- **Vitest** for unit tests (300+ tests), **Playwright** for end-to-end smoke tests
- **PWA**: SvelteKit-native service worker (offline-first), `manifest.webmanifest`, install prompt

## Visual identity

- **Primary**: medieval woodcut on parchment — warm, candle-lit, dark by default
- **Alt**: parchment-light (for daylight reading)
- **Nostalgia**: CRT terminal mode (BBS green-on-black with scanlines)

Theme tokens live in [src/app.css](src/app.css) under `@theme` and are switchable via `[data-theme]` on the root element. Settings persist to localStorage.

## Project layout

```
scripts/
  port-content.mjs       # one-shot LotGD SQL -> typed TS extractor
src/
  app.css                # Tailwind v4 + theme tokens (parchment / CRT)
  app.html               # Mobile viewport, theme bootstrap
  lib/
    components/ui/       # Shell components (header, bottom nav, ...)
    content/             # Auto-generated content tables + Zod schemas
      schema.ts          # Creature/Item/Master/Title/Mount/Companion schemas
      creatures.ts       # 288 forest + graveyard monsters
      weapons.ts         # 195 weapons across themed sets, tiers 1-15
      armor.ts           # 195 armor pieces, tiers 1-15
      masters.ts         # 14 trainers (Halder ... Turgon, LORD canon)
      titles.ts          # 32 dragon-kill rank titles, gendered
      mounts.ts          # 3 stable horses
      companions.ts      # 2 hireable adventurers
      index.ts           # public API + pickers
    components/town/     # Reusable town widgets (GearShop, ...)
    game/
      bell.ts            # LotGD bell_rand inverse-CDF table (faithful port)
      constants.ts       # Hardcoded gameplay numbers (XP curve, prices, daily caps)
      engine/            # Pure reducers (rng -> state mutations + events)
        combat.ts        # rollDamage, power moves, surprise, riposte, multi-attack
        forest.ts        # searchForest, victory/defeat handlers, doppelganger fallback
        newday.ts        # day rollover, revive, daily counter resets, bank interest
        economy.ts       # bank, healer, gypsy, inn, weapon/armor shop reducers
      factory.ts         # newWarrior() seed builder
      migrate.ts         # forward migrations across SAVE_SCHEMA_VERSION bumps
      rng.ts             # mulberry32 seeded RNG
      save.ts            # idb-keyval slots + active-slot pointer + JSON export/import
      schema.ts          # Zod schema for GameState, slot meta, HoF entries
      stores/            # rune-based stores (game, settings, hof)
  routes/
    +layout.svelte       # App shell (header + main + bottom-nav)
    +layout.ts           # ssr: false, prerender: true
    +page.svelte         # Title screen
    town/
      +page.svelte       # Town hub (5 districts, links to every venue)
      bank/              # Deposit, withdraw, daily-interest preview
      healer/            # 10/30/50/100% partial heals priced off LotGD's formula
      gypsy/             # Seance: pay for a single-line shade whisper
      inn/               # Rent a room (purse or bank pay) — restores HP, daily lock
      weapons/           # MightyE's: tier 1..level catalog with trade-in
      armor/             # Sigvar's: same shape as weapons, separate stat
    forest/
    news/                # Daily MOTD + rolling event log
    stats/
    settings/
    create/
    load/                # Save-slot picker
tests/e2e/               # Playwright smoke tests
reference/               # LotGD PHP source (gitignored, used for porting only)
```

Path aliases: `$lib`, `$content`, `$game`, `$components` (see [svelte.config.js](svelte.config.js)).

## Scripts

```bash
npm run dev          # local dev server (http://localhost:5173)
npm run build        # static SPA build to /build
npm run preview      # preview production build (port 4173)
npm run check        # svelte-check + tsc
npm test             # vitest unit tests
npm run test:e2e     # playwright (requires `npx playwright install` first)
npm run format       # prettier
npm run port:content # regenerate src/lib/content/*.ts from LotGD installer SQL
```

## Development notes

- **Saves are local.** All state lives in IndexedDB. There is no backend.
- **Reference material.** [Legend of the Green Dragon](https://github.com/stephenKise/Legend-of-the-Green-Dragon) source is kept under `reference/` (gitignored). It is used only for porting mechanics, formulas, and content data; runtime never depends on it.
- **Content is generated, not authored.** The seven files under `src/lib/content/*.ts` are produced by `npm run port:content`. Hand-edits get clobbered on the next port — make adjustments in `scripts/port-content.mjs` (rewrites, renames, type cleanup) instead. Two LORD-canon overrides are baked in: master 1 → **Halder**, master 14 → **Turgon**.
- **LORD vs LotGD.** We use LotGD's content scale (288 monsters, levels 1–15) but keep LORD's narrative names and the Mate's Revenge story arc. The renames live in `scripts/port-content.mjs#FLAVOR_REWRITES` so they're easy to extend.
- **Combat fidelity.** The damage roll is a faithful port of LotGD's `bell_rand` inverse-CDF table — same 401-entry curve, same `min + value * (max-min)` remap. Power-move thresholds (1.5×/2×/3×/4× of base attack) and the 5% triple-pool lucky-strike are byte-equivalent to `lib/battle-skills.php`. Multi-attack chance scales with dragon kills exactly as LotGD's `ggchancetodouble`.
- **Economy fidelity.** Bank interest is a uniform integer percent in `[1%, 10%]` per LotGD `newday.php`, suppressed when turns remaining > 4 (the "lazy player" gate) or balance ≥ 100 000 gold. Healer cost = `round(ln(level) * (missing_hp + 10))`. Inn cost = `round(level * (10 + ln(level)))` from the purse, +5% surcharge from the bank. Gypsy cost = `level * 20`. Weapon/armor trade-in is a flat 75% of the current tier's list price, and the per-tier price ladder matches `installer_sqlstatements.php` row-for-row.
- **Theme boot.** A tiny inline script in `app.html` reads `localStorage['lord:settings'].theme` and applies it to `<html data-theme>` before first paint, so reloads never flash the default parchment palette.
- **Progression-aware UI.** The Cavern tab in the bottom nav is hidden until `player.level >= CAVERN_LEVEL_GATE` (5). The Dragon Cave tile in the Town hub is hidden until ~`MAX_LEVEL - 2`. The Mate's Revenge / Chronicler tile is hidden pre-Red-Dragon. Violet's Cottage and Barak's House tiles are gendered. Cavern sub-area buttons (Old Magician, Waterfall, Diamond Mine) are pre-disabled with a helper line when below the cavern level gate even on direct URLs. Engine gates are still the source of truth — UI gating is a presentation layer that mirrors them so a fresh warrior at level 1 isn't shown buttons the engine will refuse to honor.
- **State-driven scene art.** Every `SceneFrame` art component accepts a derived prop that adjusts the image's mood without commissioning new PNGs (we layer CSS filters + tinted overlays, the same trick `CavernWomenScene` already shipped). Notable wirings:
  - `TownScene` → 4 phases (`dawn` / `day` / `dusk` / `night`) derived from `daily.turns / TURNS_PER_DAY`.
  - `ForestScene` → 3 stages (`lush` / `haunted` / `cursed`) derived from `player.dragonKills`.
  - `DragonScene` → adds a `defeated` dim-and-cool overlay once `quest.redDragonDefeated` / `quest.obsidianDefeated`.
  - `SmithScene` → 3 stages (`cold` / `heated` / `quenched`) driven by the `heartforge`, `true-name`, `old-kings-blade` plot points.
  - `HealerScene` → 3 stages (`ready` / `wounded` / `deceased`) driven by `player.hp / player.maxHp` and `player.alive`.
  - `InnScene` → 3 stages (`busy` / `settled` / `retired`) driven by daily flags (`innRented`, `sethSongUsed`, `bartenderDrinkUsed`).
  - `VioletsCottageScene` → 4 stages (`curious` / `courting` / `engaged` / `wedded`) wired to the four PNG variants in `static/scenes/violets-cottage*.png`.
  - `BaraksHouseScene` → 3 stages (`visiting` / `engaged` / `wedded`) using a CSS overlay (no extra PNG yet).
  - New `WarriorBannerScene` is a class-aware SVG crest that tops the Stats page (no PNG required); class sigil, level tier color, and a faint draconic ring once `dragonKills >= 1` give the player a visible reflection of their current run.
- **Plan.** All 14 phases of the build plan are complete: 1 (foundation), 2 (state & saves), 3 (content port — 288 creatures, 195 weapons, 195 armor, 14 masters, 32 titles), 4 (core loop), 5 (town services — bank, inn, healer, gypsy, weapon/armor shops, news), 6 (training — 15 masters with DK-scaled stats, level-ups), 7 (encounters & inn — forest event catalog, Seth's song, flirts, marriage stub), 8 (Red Dragon endgame + persistent Hall of Fame), 9 (Mate's Revenge — 7 plot points, Obsidian Dragon, multiple endings), 10 (the five classic IGMs — Pawn Shop, Forest Outhouse, LORD Cavern + sub-areas, Violet's Cottage, Barak's House), 11 (bespoke SVG scenes, monster archetypes, NPC portraits, FX, CRT toggle), 12 (audio, a11y, perf, full happy-path E2E), 13 (PWA manifest, service worker, install prompt, offline-first caching), 14 (fight-screen layout overhaul — shared `FightLayout` / `CombatLog` / `EventTicker` with HP-bar damage floaters; per-warrior 18+ consent gate wired into character creation and Settings; the Cavern Women IGM that Settings had been promising; fade-to-black marriage-night vignettes for Violet, Barak, and Seth).

## Save format

Saves are stored in IndexedDB via `idb-keyval` under three databases:

- `lord-saves` — the active gameplay state per slot, keyed `slot:0`, `slot:1`, `slot:2`. Each value validates against the [`GameStateSchema`](src/lib/game/schema.ts) at load time.
- `lord-meta` — last-played slot pointer + per-slot metadata (warrior name, level, day, last-saved timestamp).
- `lord-hall-of-fame` — appended on every Red Dragon victory, independent of save slots so heroes survive across deletions and class/gender resets.

The schema version is tracked under `SAVE_SCHEMA_VERSION` in [`src/lib/game/schema.ts`](src/lib/game/schema.ts). When the version bumps, `migrate.ts` upgrades older saves before they ever hit the runtime.

**v2 (Phase 14)** added three fields, forward-migrated automatically:

- `meta.adultConsent: boolean` and `meta.adultConsentAt: number | null` — a per-warrior 18+ affirmation, captured at character creation and consumed by `isMatureUnlocked()` ([src/lib/game/stores/settings.svelte.ts](src/lib/game/stores/settings.svelte.ts)). Existing v1 saves migrate to `false`; mature content stays locked unless the player creates a new warrior with the option enabled.
- `igm.cavernWomen: { visitsToday, flags }` — backing state for the Cavern Women sub-area at `/cavern/cavern-women/`.
- `daily.pendingTurnBonus: number` — used by the marriage-night vignette to grant +1 forest turn tomorrow; consumed (and capped at 5) by `advanceDay`.

### Cloud sync seam

There is no built-in cloud sync. The seam, however, is intentionally narrow:

- **Export**: `Settings → Save data → Export to JSON` produces a self-contained payload via `game.exportJson()` ([game.svelte.ts](src/lib/game/stores/game.svelte.ts)). The payload is round-trippable across browsers/devices and is the source of truth for back-ups.
- **Import**: paste a previously-exported JSON into the same panel and `game.importJson(slot, json)` rehydrates that slot, running the same migration + Zod validation that local loads use.

To bolt on third-party sync (Dropbox, Drive, etc.) wire the same export/import functions to your storage of choice — no other gameplay code needs to change.

## Roadmap (Phases 15–17)

The Phase 14 plan ships the layout overhaul and the long-promised adult-content gate, and queues a longer-range roadmap targeted at "endlessly playable":

- **Phase 15 — Combat & loot depth.** Status effects (poison/bleed/stun/blessed) on the existing buff scaffold; affixed loot drops (`Sharp +1 atk`, `Heavy -5% flee`) on top of the tier system; live mounts + companions (the content tables already exist but have no gameplay); a small branching skill tree per class.
- **Phase 16 — Endless playability.** New Game+ "Dragon Heritage" inheritance from past HoF entries (capped, no snowball); achievements & HoF badges; seasonal real-calendar events; one-day random town mini-quests via the News engine; daily login-streak rewards.
- **Phase 17 — Story expansion.** Factions (Tradeway Watch / Forest Folk / Dragon Cultists) accruing reputation through IGM choices; two more IGMs (an async-snapshot PvP arena and an alchemy lab); procedural side-quests from the Chronicler/gypsy; class prestige after Obsidian victory.

## Deploying

The build is a fully static SPA in `build/`. Drop it on any static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages, S3+CloudFront, plain nginx). The service worker requires HTTPS in production; localhost is exempt.

```bash
npm install
npm run build
# → build/ contains index.html, _app/, manifest.webmanifest, service-worker.js, icons, etc.
```

For continuous-preview deploys, point your provider at the repo and use:

- Build command: `npm run build`
- Output directory: `build`
- Node version: 20 or newer (matches local dev)

## License

To be decided.
