# Art Prompts — Fully Resolved (Copy-Paste Ready)

This file is generated from `docs/art-prompts.md` with all placeholder variables expanded in-place. Every prompt below is complete and directly pasteable.

---

This document is the single source of truth for the art pass on **Legend of the Red Dragon** (this fork). It catalogs every static screen, defines a shared style guide and character bible, and ships ready-to-paste AI image-generation prompts for ~63 individual assets.

The Ripterm-era originals shared by the user (LORDFRM1, LORDBART, LORDDRAG, LORDHEAL, etc.) are referenced here by name. They live alongside the parent chat in the Cursor project's `assets/` folder. When using an image AI that accepts reference images, feed the cited original alongside the text prompt. When using a text-only model, the prose alone is sufficient.

> **Style direction (decided)**: HD painterly fantasy illustration, **not** pixel-art. Cinematic, candle-warm, parchment-toned. The Ripterm originals are **inspiration only** — composition cues, character archetypes, mood — never traced.

---

## I. Style Guide

### Universal style anchor

Paste this sentence into every prompt verbatim. It is what makes the assets feel like one game:

> **Style anchor**: *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures."*

### Universal negative prompt

> **Negative prompt**: *"no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

### Palette

Hex codes the painter (or model) should weight toward:

| Token | Hex | Usage |
|-------|-----|-------|
| Candle gold | `#d4a84a` | rim light, gold leaf, lanterns, torches, scrolls |
| Ember | `#b85c3c` | hearths, dragon scales, sunset glow |
| Oxblood | `#5a1a1a` | dragons, blood, deep cloth |
| Ink | `#1a0f08` | nighttime backgrounds, deep shadow |
| Parchment | `#e8d8a8` | scrolls, captions, daylight stone |
| Iron | `#3a3a3a` | armor, weapons, anvils |
| Moss | `#3a5a2a` | forest |
| Indigo dusk | `#1a1a3a` | sky, distance |

### Lighting rules

- **Indoor scenes**: single warm key light from a hearth, candle, or lantern. Background falls into deep shadow. Faces lit ¾ from camera-right by default.
- **Outdoor day**: overcast or golden-hour, never harsh midday. Cool indigo skies, warm earth.
- **Outdoor night**: pale cool moon as key, warm torch as fill from below frame.
- **Dragon lairs**: subterranean glow from below — embers, magma, or moonshafts through cracks.

### Composition rules

- **Safe area**: keep the subject within the central 74% of the frame so a 13% margin on every side is available for the in-game `SceneFrame` caption and UI. The corners must read fine as decorative bleed.
- **Subject clarity**: a banner has exactly one subject (the room, the NPC, the doorway). Cutscenes can have two.
- **Negative space**: leave readable, unbusy negative space along the bottom third of banners — captions sit there.

### Aspect ratios

| Bucket | Ratio | Pixel target | Used for |
|--------|-------|--------------|----------|
| Banner | 21:9 | 2520×1080 | Room headers in `SceneFrame` |
| Hero   | 16:9 | 1920×1080 | Title, cutscenes, victories, defeats |
| Square | 1:1  | 1024×1024 | NPC portraits, monster archetypes |
| Tile   | varies | seamless | Frames, scroll overlays |

### Prompt anatomy

Every scene below follows this template so blocks are interchangeable:

```
Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.
[Subject + setting + composition + time of day]
[Character refs: pulled verbatim from §II Character Bible]
[Lighting + mood]
[Camera/framing + aspect ratio]
[Negative prompt sentence]
```

---

## II. Character Bible

Stable visual descriptions for every recurring character. **Copy the full descriptor block** into any scene where the character appears. Do not paraphrase — verbatim repetition is what keeps the model consistent across assets.

### `[character: Olivia]` — the Gypsy Seer

> *"A weathered woman in her late fifties, lean build, olive-tan skin, sharp cheekbones, raven-black hair pulled under a deep crimson silk headscarf bound with a single gold band across the brow; kohl-lined hazel eyes, brass hoop earrings; layered burgundy and amber wool shawls fringed with tarnished gold thread over a black blouse; calloused hands always cupped around a brass bowl, a tarot card, or a shard of crystal; expression: knowing, mournful, never surprised."*

Inspiration reference: LORDTAV (the standing figure in red).

### `[character: Seth Able]` — the Bard

> *"A man in his early thirties, average height, sun-tanned skin from road travel, layered chestnut hair to the shoulders with a slight wave, light scruff on jaw, deep brown eyes, smile-lines around the mouth; wearing a faded indigo linen tunic under a soft russet leather doublet with bone toggles, dark wool trousers tucked into worn travel boots; signature accessory: a six-string mandolin-lute slung on a leather strap of woven cord and brass studs, fingerboard worn pale; expression: a half-smile, eyes far-focused as if hearing a song nobody else can."*

### `[character: Violet]` — the Barmaid

> *"A young woman in her early twenties, fair skin with a faint blush, long auburn hair half-up in a loose braid with the rest falling over one shoulder, hazel eyes, full lips, a small mole at the right corner of her mouth; wearing a cream-white peasant blouse pulled wide off the shoulders, a lavender bodice laced with black ribbon, a simple muslin apron; black velvet choker with a single small gold drop; carries either a foaming tankard or a stack of parchment menus; expression: warm, mischievous, alert."*

Inspiration reference: LORDBART.

### `[character: Cedrik]` — the Bartender

> *"A man in his late forties, broad-shouldered, six feet tall, ruddy complexion; bald on top with a thick wreath of grey hair around the back, full salt-and-pepper beard cut square at the chest; pale blue eyes, a thin scar bisecting the left brow; wearing a loose linen shirt rolled to the elbows, brown leather apron stained with hop-water and ash, hammer-and-anvil belt buckle in dull brass; carries a polishing rag tucked into the apron strings; expression: dry, watchful, says little."*

### `[character: Barak]` — the Gambler

> *"A man in his late thirties, tall and lean, olive skin, glossy black hair tied at the nape with a leather thong, sharp jaw clean-shaven, single small gold hoop in the left ear; wearing a deep-indigo brocade vest patterned with black filigree over a black silk shirt with full sleeves cuffed in silver, charcoal trousers, polished knee-high boots; signature accessory: a deck of well-worn tarot-style cards in his right hand and a thin unlit cigarillo in the left; expression: amused, evaluating, never quite friendly."*

### `[character: Halder]` — Master 1

> *"A wiry man in his late sixties, weathered and tan, short white hair brushed back, salt-and-pepper short beard trimmed close, pale grey eyes that miss nothing; wearing a sleeveless brown leather jerkin over a coarse linen shirt, brown trousers wrapped at the calf with cord, soft moccasin boots; carries a wooden practice dagger at the belt; expression: kind but sizing you up; the patient teacher."*

### `[character: Turgon]` — Master 14, the Lord

> *"A man in his early sixties, still imposing, six feet tall, silver-grey hair pulled into a high topknot bound in red cord, long silver mustache that drops past the jaw, weather-bronzed skin, dark calm eyes; wearing lacquered red plate armor with curved overlapping plates and gold filigree at the shoulders and breastplate, a black silk under-robe at the throat, a long two-handed katana strapped diagonally across the back, hilt over the right shoulder; expression: severe, measured, a man who has buried friends."*

Inspiration reference: LORDTURG.

### `[character: MightyE]` — the Weapon-Smith

> *"A man in his late thirties, barbarian build with a thick neck and heavy shoulders, sun-bronzed skin, completely bald, full thick black goatee, dark eyes, tribal black-ink tattoos coiling down both arms; wearing only a brown leather apron over bare chest, leather wrist wraps, heavy belt with iron rings; carries an oversized two-handed war hammer resting on the shoulder; expression: scowling appraisal, like he's pricing your spine."*

Inspiration reference: LORDTHEF.

### `[character: Sigvar]` — the Armorer

> *"Same archetype as MightyE — barbarian build, sleeveless — but distinct: ash-blond hair tied at the back, full braided blond beard, pale Nordic complexion, navy-blue leather apron with bronze rivets, blue runic tattoos on the left arm; carries a domed iron helm under one arm and a polishing cloth in the other; expression: gruff but appraising, the craftsman version of a tailor."*

### `[character: The Healer]`

> *"An ageless figure of indeterminate gender, hooded, only the lower half of the face visible: thin lips and a small jaw, no chin hair, skin the color of old parchment; wearing voluminous robes the color of dried sage and turmeric, layered with stoles patterned with faded medical sigils, a rope belt with hanging vials and dried herb bundles; smoke-stained hands always holding a mortar or a clay cup; expression: serene, voice presumed soft."*

### `[character: The Pawnbroker]`

> *"A wiry man of indeterminate middle age, hawkish nose, sharp chin, slicked dark hair receding at the temples, a single brass eyepiece on a chain that hangs around the neck and is held to the right eye when appraising; wearing fingerless leather gloves, a deep purple velvet waistcoat over a cream shirt with a high collar, ink-stained cuffs; surrounded by overflowing trays of trinkets; expression: a perpetual half-smile that never reaches the eyes."*

### `[character: The Old Magician]`

> *"A small old man in his eighties, less than five feet tall, only the upper half of him ever visible above the stone tabletop, wild white beard tumbling onto the table, white hair sticking up in tufts, cracked round spectacles on a long nose, lavender-blue robe with frayed sleeves and silver moon-and-star embroidery; one knobby hand resting on a brass coin, the other on a battered kettle; expression: alert, twinkling, slightly larcenous."*

Inspiration reference: LORDWIZ2.

### `[character: The Sage in the Hollow]`

> *"An ancient druidic figure, gender ambiguous, frame thin and slightly stooped, ash-white hair to the shoulders unbound, a crown of polished antler-twigs and woven moss; pale milky eyes that may or may not see; wearing a long mantle stitched from layered moss, lichen, and bark scraps over an undyed linen tunic, bare feet, fingernails like horn; carries a knotted ash-wood staff topped with an amber bead; expression: still as carved wood."*

### `[character: The Heartforge Smith]`

> *"A man in his early sixties, stocky and short, leather eyepatch over the right eye, single thick braided iron-grey beard hanging to mid-chest, the left eye pale and sharp, soot-blackened bald scalp; wearing a sleeveless leather smock blackened by fire, heavy bracers, an iron-link belt with hanging tongs; calloused hands; expression: spare, unsmiling, attentive — a man who has not been surprised in forty years."*

### `[character: Player Warrior, M]`

> *"A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert."*

### `[character: Player Warrior, F]`

> *"A young-to-middle-aged woman, athletic build, seen always from behind or in three-quarter profile so the face never reads; chainmail hauberk fitted over a corseted leather over-tunic dyed deep oxblood, the same hooded oxblood cloak with the iron dragon-pin, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; long auburn or black braid down the back; the face is intentionally never visible."*

### `[character: The Red Dragon]`

> *"A massive Western dragon, body the length of a longhouse, wings folded; oxblood-red scales overlapping like roof slate with copper highlights along the dorsal ridge, paler dusty-rose belly with banded ridges; long sinuous neck, broad horned skull with two backswept ram-style horns, gold cat-slit irises, a smoking nostril; mouth full of staggered ivory teeth; one foreclaw resting on a heap of looted gold; expression: ancient, irritated, immortal-bored."*

Inspiration reference: LORDDRAG.

### `[character: The Obsidian Dragon]`

> *"A long-bodied female dragon, leaner and more serpentine than the red, scales of polished black volcanic glass with thin veins of dim ember-red glowing along every seam; longer neck and a more delicate skull, four straight black horns swept back, single crest of black needle-spines down the spine; eyes a sorrowful pale gold; the silhouette reads female by elongation rather than ornament; mouth often closed; expression: grieving, patient, terrible."*

---

## III. Scene Catalog

Three buckets, ordered alphabetically by id within each bucket. Every prompt block is self-contained and copy-pasteable.

### A. Locations (24)

#### A1. `title` — Title screen — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A wide cinematic establishing shot at golden-hour dusk: a small medieval kingdom nestled in a green valley between snow-capped mountains, a winding dirt road approaching the viewer through a golden meadow, tiny rooftops and a banner-topped keep visible at center distance, a thin column of smoke rising from one chimney, a pair of crows circling overhead, the silhouette of a single dragon's wing far back over the mountains barely visible against the sunset; foreground: a wayside post with a crow perched on it, no figures.*
>
> *Lighting: warm orange-gold key from the setting sun behind the mountains, long indigo shadows pulling toward the camera, soft volumetric light through the meadow grass.*
>
> *16:9 cinematic frame, deep depth of field, eye level, the lower third reads as open negative space for the title to overlay later.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDINT2.

#### A2. `town-square` — Town hub `/town` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A cobblestone medieval town square at early evening, viewed slightly elevated as if from a balcony: a stone well at center surrounded by a milling crowd of merchants, hooded travelers, and children; pitched-roof timber-and-plaster buildings on three sides — a tavern with a swinging hare-shaped sign, a stone-walled bank with iron-banded doors, a shop with shields hung outside; warm light spilling out of leaded glass windows; smoke from chimneys; a pair of stray dogs near a vendor cart; distant snow-capped mountains rising behind the rooftops.*
>
> *Lighting: ambient blue dusk overhead, warm pools of yellow lantern light at every doorway, golden hour light striking the highest rooftops.*
>
> *21:9 banner crop, eye-level, deep focus, lower third reads as cobblestones with negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: Lordtwn.

#### A3. `bank` — `/town/bank` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Interior of a medieval bank, late afternoon, viewed across a polished oak counter: behind the counter a massive iron-banded vault door stands ajar, revealing tall stacks of gold coins and a single open ironbound chest with a ruby-set lid spilling more coin onto a flagstone floor; a brass scale, an inkwell, a leather ledger, and a long quill rest on the counter; sconces along stone walls cast warm light; a high arched window with leaded glass shows blue dusk outside.*
>
> *Lighting: warm gold key from coin-glow and sconces, cool blue secondary from the window, the vault interior is nearly white-hot with gold reflection.*
>
> *21:9 banner, eye-level, the counter occupies the lower foreground as negative space, the vault is the focal point at center-right.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDBANK.

#### A4. `healer` — `/town/healer` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Interior of a smoky herbalist's hut, viewed slightly off-center: a stone-arched fireplace at left with a hanging blackened cauldron over low embers, drying herb bundles strung from low ceiling beams, a tall apothecary's bookshelf at right packed with leather-bound tomes, glass bottles of green and amber liquid, a clouded brain in a jar, a polished horned skull as a paperweight, a guttering yellow candle on a brass dish; a worn wooden bench in front of the fire with a folded blanket; warm haze of wood-smoke filling the air; no figures present.*
>
> *Lighting: warm orange key from the embers below frame, soft secondary from the candle on the shelf, deep umber shadow throughout, motes of dust caught in the firelight.*
>
> *21:9 banner, eye-level, the bench and floor in lower foreground reads as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDHEAL.

#### A5. `inn` — `/town/inn` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Interior of a busy medieval tavern at night, viewed across a heavy oak bar: at left a young bard sits on a stool playing a lute under a wall sconce, framed by carved wooden pillars; at right behind the bar a barmaid in a lavender bodice turns to the viewer, a foaming tankard in one hand; between them, the bar's polished length is empty save for a leather purse and a guttering candle; a hung bouquet of dried wheat and a small carved-wood family crest hang above the bar; in the deep background, a fireplace casts orange light onto stone walls and the silhouettes of seated patrons.*
>
> *Characters: A man in his early thirties, average height, sun-tanned skin from road travel, layered chestnut hair to the shoulders with a slight wave, light scruff on jaw, deep brown eyes, smile-lines around the mouth; wearing a faded indigo linen tunic under a soft russet leather doublet with bone toggles, dark wool trousers tucked into worn travel boots; signature accessory: a six-string mandolin-lute slung on a leather strap of woven cord and brass studs, fingerboard worn pale; expression: a half-smile, eyes far-focused as if hearing a song nobody else can., A young woman in her early twenties, fair skin with a faint blush, long auburn hair half-up in a loose braid with the rest falling over one shoulder, hazel eyes, full lips, a small mole at the right corner of her mouth; wearing a cream-white peasant blouse pulled wide off the shoulders, a lavender bodice laced with black ribbon, a simple muslin apron; black velvet choker with a single small gold drop; carries either a foaming tankard or a stack of parchment menus; expression: warm, mischievous, alert..*
>
> *Lighting: warm gold key from sconces and the distant fireplace, secondary cool blue from a single small high window, faces caught in pools of pulp-warm light, deep shadows.*
>
> *21:9 banner, eye-level across the bar, the bar surface in lower foreground reads as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: Lordinn.

#### A6. `gypsy-tent` — `/town/gypsy` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Interior of a gypsy seer's tent at midnight, viewed from the entry flap: at center a small round table draped in deep crimson silk fringed with gold coins, a clouded crystal ball on a brass stand catching candlelight from within itself, a fan of tarot cards spread across the table; the seer Olivia is seated behind the table, looking up at the viewer; the back of the tent is hung with star-patterned indigo and gold tapestries; an oil lamp on a brass tripod glows orange to one side; faint smoke from a censer curling up from below frame.*
>
> *Character: A weathered woman in her late fifties, lean build, olive-tan skin, sharp cheekbones, raven-black hair pulled under a deep crimson silk headscarf bound with a single gold band across the brow; kohl-lined hazel eyes, brass hoop earrings; layered burgundy and amber wool shawls fringed with tarnished gold thread over a black blouse; calloused hands always cupped around a brass bowl, a tarot card, or a shard of crystal; expression: knowing, mournful, never surprised..*
>
> *Lighting: cool moonlit blue leaking through tent seams overhead, warm orange from the oil lamp at one side, the crystal ball glows with its own pale internal light.*
>
> *21:9 banner, low eye-level, the table fills the lower third as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDTAV.

#### A7. `weapons-shop` — `/town/weapons` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Interior of a medieval weapon shop, viewed across a long stone counter: behind the counter the merchant MightyE leans on his oversized war hammer, scowling at the viewer; the back wall is hung with crossed swords, axes, polearms, a longbow, and a row of daggers; a small sealed beer keg, a barrel of arrow shafts, and a whetstone wheel sit on the floor; a single torch burns in a wall sconce.*
>
> *Character: A man in his late thirties, barbarian build with a thick neck and heavy shoulders, sun-bronzed skin, completely bald, full thick black goatee, dark eyes, tribal black-ink tattoos coiling down both arms; wearing only a brown leather apron over bare chest, leather wrist wraps, heavy belt with iron rings; carries an oversized two-handed war hammer resting on the shoulder; expression: scowling appraisal, like he's pricing your spine..*
>
> *Lighting: warm orange key from the wall torch, hard shadows on the weapons casting silhouettes against the stone wall, deep cool fill from a small high window at left.*
>
> *21:9 banner, slightly low eye-level so the merchant looms, counter occupies the lower foreground.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDTHEF.

#### A8. `armor-shop` — `/town/armor` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Interior of a medieval armorer's shop, viewed across a long oak counter: behind the counter the merchant Sigvar holds a polishing cloth and a domed iron helm; the back wall is hung with a great kite shield bearing a red cross on white, a polished round buckler, a chain shirt on a wooden mannequin, and a row of mailed gauntlets on hooks; a battered anvil sits in the back corner with a leather apron draped over it.*
>
> *Character: Same archetype as MightyE — barbarian build, sleeveless — but distinct: ash-blond hair tied at the back, full braided blond beard, pale Nordic complexion, navy-blue leather apron with bronze rivets, blue runic tattoos on the left arm; carries a domed iron helm under one arm and a polishing cloth in the other; expression: gruff but appraising, the craftsman version of a tailor..*
>
> *Lighting: warm gold key from a forge mouth glowing in the back-right corner, a single high window casting cool blue light across the polished steel, every metal surface returns a soft specular highlight.*
>
> *21:9 banner, slightly low eye-level, counter in lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDARMR.

#### A9. `training` — `/town/training` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Wide exterior view of a stone-walled training yard at late morning: in the foreground a knight in violet-purple plate armor sits mounted on a small black warhorse facing the viewer, a tournament lance held at rest; at left a barbarian student spars with a small monk-trainee with wooden staves, a third archer at far left looses an arrow at an unseen target; in the background a row of stone arches and a tall archery butt; loose sand on the ground churned up by boots.*
>
> *Lighting: bright but overcast daylight key from above and slightly camera-left, soft fill, no harsh shadows, dust motes in the air.*
>
> *21:9 banner, eye-level, the foreground sand reads as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDKING.

#### A10. `violets-cottage` — `/town/violets-cottage` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Exterior of a small thatched-roof cottage nestled deep in a forest at twilight, viewed from a winding dirt path through low ferns: warm yellow light glows through diamond-paned windows, a stone chimney puffs a thin trail of woodsmoke, honeysuckle climbs a porch trellis, a single lantern burns by the door; massive ancient oak trees frame the scene at left and right, their leaves washing the upper half of the frame in deep emerald green.*
>
> *Lighting: cool indigo dusk sky overhead through the canopy, warm gold key spilling from the cottage windows and lantern, soft fireflies suggested as a few warm motes near the porch.*
>
> *21:9 banner, eye-level on the path, the path itself runs through the lower third as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LRDKING1.

#### A11. `baraks-house` — `/town/baraks-house` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Interior of a card-player's parlor at midnight, viewed across a green-felt round table: a cracked oil lamp on the table casts a hot pool of light on a half-played hand of tarot-style cards, a small brass scale of coin, two glass tumblers half-full of dark wine, and an ornate carved-bone dice cup; in the deep background, leaning against a velvet chaise, the gambler Barak watches the viewer with one card raised between two fingers; the walls are paneled in dark walnut hung with framed playing cards and a stuffed raven on a perch.*
>
> *Character: A man in his late thirties, tall and lean, olive skin, glossy black hair tied at the nape with a leather thong, sharp jaw clean-shaven, single small gold hoop in the left ear; wearing a deep-indigo brocade vest patterned with black filigree over a black silk shirt with full sleeves cuffed in silver, charcoal trousers, polished knee-high boots; signature accessory: a deck of well-worn tarot-style cards in his right hand and a thin unlit cigarillo in the left; expression: amused, evaluating, never quite friendly..*
>
> *Lighting: a single warm key from the table lamp, the rest of the room receding into walnut shadow, cool moonlight bleeding through a single small window high on the right wall.*
>
> *21:9 banner, low eye-level across the felt, the table fills the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A12. `pawn-shop` — `/town/pawn-shop` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Interior of a cluttered pawn shop, viewed across a glass-topped wooden counter: behind the counter the pawnbroker leans forward holding a single polished gemstone up to his brass eyepiece; the back wall is a wall of disorganized treasure — a tarnished silver candelabra, a moth-eaten king's banner, a battered helm with a missing nose-guard, a hand-cranked music box, a stack of leather-bound books, an old wedding ring on a velvet pillow, a chipped sword in a peeling scabbard; trays in the counter glass display rings, daggers, and small bottles.*
>
> *Character: A wiry man of indeterminate middle age, hawkish nose, sharp chin, slicked dark hair receding at the temples, a single brass eyepiece on a chain that hangs around the neck and is held to the right eye when appraising; wearing fingerless leather gloves, a deep purple velvet waistcoat over a cream shirt with a high collar, ink-stained cuffs; surrounded by overflowing trays of trinkets; expression: a perpetual half-smile that never reaches the eyes..*
>
> *Lighting: warm gold key from a hanging brass-and-glass lantern over the counter, hard catch-light off the gemstone, cool fill from a single small barred window at the upper-left, deep shadow in the corners.*
>
> *21:9 banner, eye-level across the counter, counter glass reads as the lower foreground negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A13. `smith-heartforge` — `/town/smith` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Interior of an ancient hidden smithy carved into the underside of a sea cliff, viewed from the doorway: a great stone forge dominates the right side, the coals roaring white-hot, a glowing iron blade-blank lying on the anvil; the smith stands at the anvil with a long tongs in one hand and a hammer raised in the other; the rough rock walls behind him are hung with strange tools the camera cannot fully name, mounted dragon scales of various sizes, and an old shield with a sun-and-anchor sigil; a brass speaking tube emerges from the wall.*
>
> *Character: A man in his early sixties, stocky and short, leather eyepatch over the right eye, single thick braided iron-grey beard hanging to mid-chest, the left eye pale and sharp, soot-blackened bald scalp; wearing a sleeveless leather smock blackened by fire, heavy bracers, an iron-link belt with hanging tongs; calloused hands; expression: spare, unsmiling, attentive — a man who has not been surprised in forty years..*
>
> *Lighting: dominant white-hot key from the forge below frame, secondary cool blue from a single shaft of moonlight through a crack in the cliff ceiling, sparks and embers drifting upward.*
>
> *21:9 banner, low eye-level so the forge dominates, the floor and a section of dirt in the lower foreground reads as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A14. `forest` — `/forest` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A deep ancient forest at twilight, viewed from a path between two enormous gnarled oak trees that frame the edges of the image; the path winds away into a gloom of mossy stones and roots, distant ferns, a fallen log; high on a branch of the right-hand oak a large red-headed vulture watches the viewer with one yellow eye, its wings half-folded; faint mist among the lower trunks; pale moonlight cuts through the canopy in two soft shafts.*
>
> *Lighting: cool moonlight key from above, deep moss-green and indigo shadows, a tiny warm spark in the deep middle distance suggesting a torch carried by something unseen.*
>
> *16:9 hero, eye-level on the path, the path itself fills the lower third as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDFRST.

#### A15. `forest-outhouse` — `/forest/outhouse` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A weathered wooden outhouse leaning between two ancient oak trees deep in the forest at twilight, viewed slightly low: warped grey planks, a crooked door hung by one rusted hinge, a moon-and-star ventilation cutout, a stack of dry leaves piled at the base, a single tarnished horseshoe nailed above the door for luck, knee-high ferns growing wild around the structure; in the deep background, the suggestion of more trees fading into mist; one tiny mouse silhouetted on the doorstep.*
>
> *Lighting: cool blue dusk key from above the canopy, a single warm shaft of golden light catching the doorhandle, the rest of the structure in deep moss shadow.*
>
> *21:9 banner, low eye-level, ground and ferns fill the lower third as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A16. `cavern-entrance` — `/cavern` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *The mouth of a great mountain cavern, viewed from outside on a rocky scree slope at night: a yawning black archway in the cliffside, the rim hung with stalactites like teeth, faint orange torchlight emanating from far inside; old human bones half-buried at the entry; carved into the lintel above the arch in deep weathered relief is a stylized dragon coiled around a sword (do not render any letters or runes); the surrounding cliff face is cracked, glistening with mineral seeps; a thin wisp of warm vapor sighs out of the cavern.*
>
> *Lighting: cold blue moonlight key over the cliff face, warm orange glow leaking out from inside the cavern providing the only counterpoint, deep blacks inside the arch.*
>
> *21:9 banner, slightly low eye-level so the arch looms, scree slope in the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A17. `cavern-old-magician` — `/cavern/old-magician` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Inside a stone cavern chamber, viewed across a heavy stone slab table: only the upper half of the old magician peers up over the far edge of the table, both hands resting on the stone, a single brass coin set between his palms, a battered iron kettle steaming on the slab beside him; behind him the cavern wall is rough hewn rock studded with a few cut crystals catching candlelight; a low candle in a clay dish at the right edge of the table.*
>
> *Character: A small old man in his eighties, less than five feet tall, only the upper half of him ever visible above the stone tabletop, wild white beard tumbling onto the table, white hair sticking up in tufts, cracked round spectacles on a long nose, lavender-blue robe with frayed sleeves and silver moon-and-star embroidery; one knobby hand resting on a brass coin, the other on a battered kettle; expression: alert, twinkling, slightly larcenous..*
>
> *Lighting: warm gold key from the single candle on the table, soft fill from a faintly glowing crystal in the wall behind the magician, the rest of the chamber recedes into deep shadow.*
>
> *21:9 banner, eye-level just above the table edge so the slab reads as the lower-foreground negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDWIZ2.

#### A18. `cavern-waterfall` — `/cavern/waterfall` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *An underground cathedral chamber inside a vast cavern, viewed from a mossy ledge: at center a tall slender waterfall pours from a black opening high in the rock down into a circular pool ringed by smooth pebbles, its spray catching a single shaft of pale daylight that pierces a ragged hole in the cavern roof; the cavern walls glitter with pale blue mineral veins; a small hand-bound prayer-bell hangs from a stalactite at left.*
>
> *Lighting: a vertical shaft of cool sunlight as the dominant key, the spray glowing where it crosses the beam, the rest of the chamber in deep cool indigo shadow.*
>
> *21:9 banner, low eye-level on the pool ledge so the spray fills the upper two-thirds, the pebble ledge in lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A19. `cavern-diamond-mine` — `/cavern/diamond-mine` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A working mineshaft chamber inside the cavern, viewed from the back wall toward an active mining face: a low timbered ceiling supported by old beams, a horizontal seam of glittering colorless gemstones running across the rock face just beyond reach, a battered iron pickaxe leaning against the wall, a small ore-cart half-full of dull rock, a hung oil-lamp with a cracked glass chimney smoking slightly, a leather satchel and a discarded helmet on the dirt floor; one stray gemstone glittering on the ground.*
>
> *Lighting: warm orange key from the hung lamp, hard catch-light on the unmined gemstones in the wall, deep ink shadows in the corners.*
>
> *21:9 banner, slightly low eye-level so the seam catches the eye, dirt floor in lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A20. `dragon-cave-red` — `/dragon` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Inside a cathedral-sized lava-lit dragon's lair, viewed from a high stone ledge: at center the great Red Dragon is coiled atop an enormous mound of stolen gold coins, goblets, and broken weapons, its head turning slowly toward the viewer with one slit-pupil gold eye fixing on us; its scales catch the light like overlapping plates of polished oxblood; banners of ancient slain houses droop from cracks in the upper walls; deep below the gold mound, a glowing stream of magma cuts across the floor.*
>
> *Character: A massive Western dragon, body the length of a longhouse, wings folded; oxblood-red scales overlapping like roof slate with copper highlights along the dorsal ridge, paler dusty-rose belly with banded ridges; long sinuous neck, broad horned skull with two backswept ram-style horns, gold cat-slit irises, a smoking nostril; mouth full of staggered ivory teeth; one foreclaw resting on a heap of looted gold; expression: ancient, irritated, immortal-bored..*
>
> *Lighting: dominant warm orange-red key from the magma below frame, secondary cool blue moonlight through a high crack in the cavern roof, the dragon's eye returns a hot specular catch-light.*
>
> *16:9 hero, slightly low eye-level so the dragon looms, gold mound fills the foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDDRAG.

#### A21. `dragon-cliff-obsidian` — `/dragon/obsidian` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A black sea-cliff promontory at midnight, viewed from low at the cliff-edge looking up: at the top of the cliff the Obsidian Dragon stands silhouetted against a high full moon, her wings half-spread, her long neck inclined toward the ocean below; the cliff face is sheer black volcanic glass with thin veins of dim ember red running through it like cooling lava; far below, white surf breaks against jagged stacks; a single pale-grey gull tracks past the moon.*
>
> *Character: A long-bodied female dragon, leaner and more serpentine than the red, scales of polished black volcanic glass with thin veins of dim ember-red glowing along every seam; longer neck and a more delicate skull, four straight black horns swept back, single crest of black needle-spines down the spine; eyes a sorrowful pale gold; the silhouette reads female by elongation rather than ornament; mouth often closed; expression: grieving, patient, terrible..*
>
> *Lighting: cool moonlight key behind the dragon, the dragon herself read as a near-silhouette with red glow leaking through the seams of her scales, no warm key — this scene is cold and final.*
>
> *16:9 hero, low eye-level so the dragon looms above the viewer, the surf below fills the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A22. `news-board` — `/news` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A weathered town gallows-board mounted on a thick oak post in the town square at dawn, viewed straight on: the board is plastered with overlapping rough parchment notices nailed and tied in place, edges curled by weather, ink running where rain has hit; a quill, an inkwell, and a small hammer on a leather cord hang from a nail at the side; a single fresh notice in the center is blank parchment ready to be written on (do not render any letters); a stray crow on the post finial; a cobblestone street fades into morning mist behind the post.*
>
> *Lighting: cool pre-dawn blue key from above and behind, a single warm pool of golden sunrise just beginning to strike the upper-right corner of the board.*
>
> *21:9 banner, slightly low eye-level so the board dominates, cobblestones fill the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A23. `quest-tome` — `/quest` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *An open ancient leather-bound quest journal lying on a dark oak desk, viewed from above and slightly off-axis: the left-hand page is sketched with a charcoal map showing a coastline, a forest, a town, a mountain pass, and a black cliff (do not render any letters or place names); the right-hand page bears seven empty inset oval portrait frames in two columns waiting for plot-point illustrations to be added; a quill, a guttering candle in a brass holder, a folded burned letter weighted with a polished obsidian-veined dragon scale, and a small dagger as a paperweight; everything else fades into deep walnut shadow.*
>
> *Lighting: a single warm key from the candle on the desk, soft cool fill from a window off-frame at the upper-left.*
>
> *21:9 banner, top-down three-quarter angle, the desk wood reads as negative space at the bottom.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### A24. `hall-of-fame` — `/hall-of-fame` — 21:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A great stone hall lined with carved memorial slabs, viewed down its long central axis at dusk: a row of eight life-sized stone hero statues alternates left and right along the colonnade, each on a low pedestal — knights, mages, archers, monks, all in idealized heroic poses, each with a polished name-plate at its base (the plates are blank — do not render any letters); a long rolled-out red carpet runs down the floor; a circular oculus high in the ceiling lets a single shaft of pale blue twilight down onto the carpet; warm braziers in the side aisles fill the rest of the hall with soft amber.*
>
> *Lighting: cool blue oculus shaft as the dramatic central key, warm braziers as fill from each side, every statue catches a half-warm half-cool rim.*
>
> *21:9 banner, eye-level along the carpet, the carpet runs through the lower third as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

### B. NPC Portraits (12, 1:1)

All portraits use the same framing language: **chest-up three-quarter portrait against a soft painterly vignette background that hints at the character's setting (cottage interior, tavern bar, forest hollow, etc.) without competing for attention.** Subject is centered, eyes meeting the viewer (or slightly off, as noted), shoulders filling the lower third. Soft warm rim light unless the character demands cool light (Sage in the Hollow, Healer).

#### B1. `portrait-olivia` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of Olivia the Gypsy Seer against a soft painterly vignette of indigo tent silk patterned with fading gold stars. A weathered woman in her late fifties, lean build, olive-tan skin, sharp cheekbones, raven-black hair pulled under a deep crimson silk headscarf bound with a single gold band across the brow; kohl-lined hazel eyes, brass hoop earrings; layered burgundy and amber wool shawls fringed with tarnished gold thread over a black blouse; calloused hands always cupped around a brass bowl, a tarot card, or a shard of crystal; expression: knowing, mournful, never surprised. Eyes look directly at the viewer with calm sorrow, head slightly inclined, one brass earring caught by light. Lighting: warm orange key from below frame as if from a candle on her crystal ball, cool indigo fill from above. 1:1 square, the figure fills the central 70% of the frame. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B2. `portrait-seth` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of Seth Able the Bard against a soft painterly vignette of dark tavern wood and a hung sconce burning out of focus behind his right shoulder. A man in his early thirties, average height, sun-tanned skin from road travel, layered chestnut hair to the shoulders with a slight wave, light scruff on jaw, deep brown eyes, smile-lines around the mouth; wearing a faded indigo linen tunic under a soft russet leather doublet with bone toggles, dark wool trousers tucked into worn travel boots; signature accessory: a six-string mandolin-lute slung on a leather strap of woven cord and brass studs, fingerboard worn pale; expression: a half-smile, eyes far-focused as if hearing a song nobody else can. He is mid-strum, the lute body angled into the lower-left of frame, one hand on the strings, the other up the neck; eyes half-closed in the music, half-smile. Lighting: warm gold key from camera-right (the sconce), soft cool fill from camera-left. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B3. `portrait-violet` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of Violet the Barmaid against a soft painterly vignette of polished tavern bar, a half-glimpsed mug at the lower-left edge of frame. A young, voluptuous woman in her early twenties, fair skin with a faint blush, long auburn hair half-up in a loose braid with the rest falling over one shoulder, hazel eyes, full lips, a small mole at the right corner of her mouth; wearing a cream-white peasant blouse pulled wide off the shoulders, a lavender bodice laced with black ribbon, large bust, visible cleavage, a simple muslin apron; black velvet choker with a single small gold drop; carries either a foaming tankard or a stack of parchment menus; expression: warm, mischievous, alert. She is leaning on the bar, head tilted, a half-smile, hazel eyes meeting the viewer with warm mischief. Lighting: warm gold key from camera-left as if from the bar's hung lantern, soft cool fill from above. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing, no framing."*

#### B4. `portrait-cedrik` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of Cedrik the Bartender against a soft painterly vignette of dark wood shelves stacked with mugs and bottles, all out of focus. A man in his late forties, broad-shouldered, six feet tall, ruddy complexion; bald on top with a thick wreath of grey hair around the back, full salt-and-pepper beard cut square at the chest; pale blue eyes, a thin scar bisecting the left brow; wearing a loose linen shirt rolled to the elbows, brown leather apron stained with hop-water and ash, hammer-and-anvil belt buckle in dull brass; carries a polishing rag tucked into the apron strings; expression: dry, watchful, says little. He is polishing a brass tankard with a rag, both hands occupied, eyes flicked sideways at the viewer with watchful neutrality. Lighting: warm gold key from camera-right (a wall sconce), soft cool fill from a small high window camera-left. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B5. `portrait-barak` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of Barak the Gambler against a soft painterly vignette of dark walnut paneling and a half-suggested framed playing card behind his shoulder. A man in his late thirties, tall and lean, olive skin, glossy black hair tied at the nape with a leather thong, sharp jaw clean-shaven, single small gold hoop in the left ear; wearing a deep-indigo brocade vest patterned with black filigree over a black silk shirt with full sleeves cuffed in silver, charcoal trousers, polished knee-high boots; signature accessory: a deck of well-worn tarot-style cards in his right hand and a thin unlit cigarillo in the left; expression: amused, evaluating, never quite friendly. He holds a single tarot-style card raised between two fingers at chest height, the unlit cigarillo at the corner of his mouth, head tilted slightly back, evaluating the viewer. Lighting: a single warm key from a low table lamp below frame, the rest in deep walnut shadow. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B6. `portrait-halder` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of Halder the first Master against a soft painterly vignette of a sun-warmed sparring yard with the suggestion of a wooden practice post out of focus behind him. A wiry man in his late sixties, weathered and tan, short white hair brushed back, salt-and-pepper short beard trimmed close, pale grey eyes that miss nothing; wearing a sleeveless brown leather jerkin over a coarse linen shirt, brown trousers wrapped at the calf with cord, soft moccasin boots; carries a wooden practice dagger at the belt; expression: kind but sizing you up; the patient teacher. He is mid-explanation, one hand raised palm-up demonstrating a grip, the other resting on the wooden practice dagger at his belt; eyes meet the viewer with patient kindness. Lighting: warm overcast daylight key from above and slightly camera-right, soft fill, no harsh shadows. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B7. `portrait-turgon` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of Turgon the Lord, master of warriors, against a soft painterly vignette of a stone keep wall and a hung red banner with a coiled black dragon (the dragon should read as a stylized graphic, not as detailed art). A man in his early sixties, still imposing, six feet tall, silver-grey hair pulled into a high topknot bound in red cord, long silver mustache that drops past the jaw, weather-bronzed skin, dark calm eyes; wearing lacquered red plate armor with curved overlapping plates and gold filigree at the shoulders and breastplate, a black silk under-robe at the throat, a long two-handed katana strapped diagonally across the back, hilt over the right shoulder; expression: severe, measured, a man who has buried friends. He stands square to the viewer, one hand on the hilt of his great two-handed katana over the right shoulder, eyes severe and unblinking. Lighting: warm gold key from camera-right (a torch), cool blue fill from camera-left, the lacquered red armor returns hard specular highlights. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B8. `portrait-mightye` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of MightyE the Weapon-Smith against a soft painterly vignette of crossed swords and axes hung on a stone wall behind him. A man in his late thirties, barbarian build with a thick neck and heavy shoulders, sun-bronzed skin, completely bald, full thick black goatee, dark eyes, tribal black-ink tattoos coiling down both arms; wearing only a brown leather apron over bare chest, leather wrist wraps, heavy belt with iron rings; carries an oversized two-handed war hammer resting on the shoulder; expression: scowling appraisal, like he's pricing your spine. He stands square, the head of his oversized war hammer resting on his right shoulder, his off-hand on his hip, scowling at the viewer. Lighting: warm orange key from camera-left (a forge mouth), the tribal arm tattoos catching the light, hard shadow on the right side of his face. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B9. `portrait-sigvar` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of Sigvar the Armorer against a soft painterly vignette of a polished kite shield hung on a wood-and-iron rack behind him. Same archetype as MightyE — barbarian build, sleeveless — but distinct: ash-blond hair tied at the back, full braided blond beard, pale Nordic complexion, navy-blue leather apron with bronze rivets, blue runic tattoos on the left arm; carries a domed iron helm under one arm and a polishing cloth in the other; expression: gruff but appraising, the craftsman version of a tailor. He holds a domed iron helm in his left hand at chest height and a polishing cloth in his right; he is mid-buff, looking up at the viewer with gruff appraisal. Lighting: warm gold key from camera-left (a forge), cool blue fill from a high window camera-right, the shield returns a soft specular highlight. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B10. `portrait-healer` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of the Healer against a soft painterly vignette of hanging dried herb bundles and bookshelves of bottles, everything out of focus. An ageless figure of indeterminate gender, hooded, only the lower half of the face visible: thin lips and a small jaw, no chin hair, skin the color of old parchment; wearing voluminous robes the color of dried sage and turmeric, layered with stoles patterned with faded medical sigils, a rope belt with hanging vials and dried herb bundles; smoke-stained hands always holding a mortar or a clay cup; expression: serene, voice presumed soft. The hood is drawn far forward so only the lower face is visible, both hands cupped around a steaming clay cup at chest height, faint herbal vapor rising; the figure is angled slightly camera-left as if listening rather than speaking. Lighting: warm orange key from below frame as if from the cup's contents, soft cool fill from above. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B11. `portrait-pawnbroker` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of the Pawnbroker against a soft painterly vignette of shelving stacked with miscellaneous trinkets, all out of focus. A wiry man of indeterminate middle age, hawkish nose, sharp chin, slicked dark hair receding at the temples, a single brass eyepiece on a chain that hangs around the neck and is held to the right eye when appraising; wearing fingerless leather gloves, a deep purple velvet waistcoat over a cream shirt with a high collar, ink-stained cuffs; surrounded by overflowing trays of trinkets; expression: a perpetual half-smile that never reaches the eyes. He is mid-appraisal: the brass eyepiece is held to his right eye by his right hand, his left hand holds a single faceted gemstone up to the eyepiece between thumb and forefinger; he is glancing past the gemstone at the viewer with his uncovered left eye, half-smiling. Lighting: warm gold key from above frame (a hung counter lantern), specular highlight off the gemstone, deep shadow behind. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### B12. `portrait-sage-in-hollow` — 1:1

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. Chest-up three-quarter portrait of the Sage in the Hollow against a soft painterly vignette of moss-draped oak boughs and ferns, everything out of focus and slightly luminous. An ancient druidic figure, gender ambiguous, frame thin and slightly stooped, ash-white hair to the shoulders unbound, a crown of polished antler-twigs and woven moss; pale milky eyes that may or may not see; wearing a long mantle stitched from layered moss, lichen, and bark scraps over an undyed linen tunic, bare feet, fingernails like horn; carries a knotted ash-wood staff topped with an amber bead; expression: still as carved wood. The sage faces three-quarter to the viewer, the antler-twig crown clearly silhouetted, both hands clasped on the head of the knotted ash-wood staff held vertical at chest height; the milky eyes do not quite focus on the viewer. Lighting: cool moonlight key from above-camera-left, a single warm spark of firefly light below frame as fill, no harsh shadows. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

### C. Plot-point cutscenes (7, 16:9)

#### C1. `pp-burned-letter` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Cinematic close-up overhead shot inside the Red Dragon's plundered hoard immediately after victory: a single half-burned scrap of parchment lying on a heap of gold coins, edges blackened and curling, only one word legible in old ink near a charred fold (do not render any letters — read as ink-strokes only); a few coins are tumbled aside revealing the parchment; a warrior's gauntleted hand reaches in from the lower-right edge to lift the corner.*
>
> *Lighting: dominant warm gold key from coin reflection, soft red ember from a dying fire just out of frame at upper-left, the unburned parchment edge catches a hot specular.*
>
> *16:9 hero, top-down three-quarter angle, the gold heap fills most of the frame as glittering negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### C2. `pp-widows-lament` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A small clearing in the deep forest at autumn dusk, viewed from a path through ferns: Olivia kneels at the foot of an enormous half-bare oak tree, her face in her hands, weeping; her crimson headscarf has slipped to her shoulders; a few orange-gold leaves drift around her on a slow wind; in the upper background, faint and pale, the ghostly silhouette of a great female dragon is just visible against the dimming sky as if barely there.*
>
> *Character: A weathered woman in her late fifties, lean build, olive-tan skin, sharp cheekbones, raven-black hair pulled under a deep crimson silk headscarf bound with a single gold band across the brow; kohl-lined hazel eyes, brass hoop earrings; layered burgundy and amber wool shawls fringed with tarnished gold thread over a black blouse; calloused hands always cupped around a brass bowl, a tarot card, or a shard of crystal; expression: knowing, mournful, never surprised..*
>
> *Lighting: cool indigo dusk key from above the canopy, a single warm shaft of golden last-sunlight catching her shoulder and the rim of the dragon silhouette, the rest in deep moss shadow.*
>
> *16:9 hero, eye-level on the path, falling leaves break up the foreground negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### C3. `pp-sage-in-hollow` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A circular forest hollow that shouldn't exist, viewed from a narrow gap between two enormous leaning oak trees whose trunks frame the image like a gateway: in the perfectly round mossy clearing the Sage in the Hollow stands at center beside a low ring of grey standing stones, his ash-wood staff in both hands, the amber-bead tip glowing gently; pale fireflies drift in slow spirals around him; the canopy above is dense, only a single shaft of pale moonlight reaches the hollow.*
>
> *Character: An ancient druidic figure, gender ambiguous, frame thin and slightly stooped, ash-white hair to the shoulders unbound, a crown of polished antler-twigs and woven moss; pale milky eyes that may or may not see; wearing a long mantle stitched from layered moss, lichen, and bark scraps over an undyed linen tunic, bare feet, fingernails like horn; carries a knotted ash-wood staff topped with an amber bead; expression: still as carved wood..*
>
> *Lighting: vertical moonlight shaft as the central key, the amber stafftip glow as warm secondary, fireflies as scattered warm sparks, the forest beyond the oaks falls into deep blue shadow.*
>
> *16:9 hero, eye-level looking through the oak gateway, the foreground roots and leaf-litter read as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### C4. `pp-ember-scale` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A close-action moment in a forest clearing at dawn: the corpse of a great sinuous wyrm lies sprawled in trampled grass, its black-and-red ribs exposed; the player warrior crouches beside its ribcage, three-quarter from the viewer, prying a single thumb-sized obsidian-veined scale free with the tip of a dagger; the freed scale is just lifting from the ribs and a faint hot ember glow leaks from its underside; a few moths circle the warm scale.*
>
> *Character: A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert. (or render as gender-neutral silhouette).*
>
> *Lighting: cool pre-dawn blue key from above, the ember scale itself is the only warm light source, casting a small hot glow on the warrior's gauntlet.*
>
> *16:9 hero, low eye-level so the wyrm's bulk dominates the upper half of the frame, the trampled grass fills the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### C5. `pp-heartforge` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Inside the Heartforge smithy, viewed across the anvil at low eye-level: the Heartforge Smith stands behind the anvil, a single ember-glowing obsidian-veined dragon scale held flat in a long pair of iron tongs in his right hand; he is examining the scale by candlelight from a low brass candle on the anvil's near edge; the forge in the background is banked low — only deep red coals — so the candle is the dominant warm key; a half-folded leather schematic and a fine-tipped silver hammer wait beside the candle; the smith's single uncovered eye reflects the scale's ember.*
>
> *Character: A man in his early sixties, stocky and short, leather eyepatch over the right eye, single thick braided iron-grey beard hanging to mid-chest, the left eye pale and sharp, soot-blackened bald scalp; wearing a sleeveless leather smock blackened by fire, heavy bracers, an iron-link belt with hanging tongs; calloused hands; expression: spare, unsmiling, attentive — a man who has not been surprised in forty years..*
>
> *Lighting: warm candle key from the anvil, secondary deep red glow from the banked forge in the background, the ember scale itself emits a soft hot bloom.*
>
> *16:9 hero, low eye-level across the anvil, anvil top fills the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### C6. `pp-true-name` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A close-up downward angle inside the Inn at midnight: a section of pried-up tavern floorboard reveals a hidden cavity beneath; lying in the cavity is an ancient hymnbook, its leather cover cracked, lying open, a folded slip of parchment tucked into the binding has been just lifted; the visible page is dense with hand-inked musical staves and glyphs (do not render letters — read as ink-marks and notation only); a single guttering candle on the floorboards beside the find is the only light source; one tavern stool leg is just visible at the upper-right edge of frame.*
>
> *Lighting: a single warm candle key, the rest of the floor falls into deep walnut shadow, a faint cool fill from the bar lantern bleeding in from upper-left.*
>
> *16:9 hero, top-down three-quarter angle, the floorboards fill most of the frame as patterned negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### C7. `pp-old-kings-blade` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Inside the Heartforge smithy at deep night, viewed across the anvil at slightly low eye-level: the Heartforge Smith holds out toward the viewer with both hands a long straight black sword laid flat across his palms — the blade is a single piece of polished obsidian-black metal with a faint ember-red running down the central fuller, the crossguard is bronze cast as twin folded dragon-wings, the hilt wrapped in old red leather; the smith's expression is solemn, almost a benediction; the forge in the background is dark and cold for once.*
>
> *Character: A man in his early sixties, stocky and short, leather eyepatch over the right eye, single thick braided iron-grey beard hanging to mid-chest, the left eye pale and sharp, soot-blackened bald scalp; wearing a sleeveless leather smock blackened by fire, heavy bracers, an iron-link belt with hanging tongs; calloused hands; expression: spare, unsmiling, attentive — a man who has not been surprised in forty years., A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert. (just an out-of-focus armored shoulder and gauntleted hand at the lower edge of frame, reaching to take the blade).*
>
> *Lighting: a single high candle key from upper-camera-right, the blade returns a long cold specular highlight along its edge, ember red glows softly from the fuller, the rest of the smithy in cool blue shadow.*
>
> *16:9 hero, low eye-level so the blade reads horizontal across the upper third, anvil top in lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

### D. Outcome / state scenes (8, 16:9)

#### D1. `outcome-death` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A grim grey stone execution chamber at midnight, viewed at low eye-level: a heavy wooden chopping block sits at center, the player warrior is collapsed face-down across it, arms hanging limp; a great two-handed executioner's axe is embedded in the stone wall behind, blood streaks along the blade and along the stone; a high small barred window high on the right wall lets a single shaft of cold moonlight cut down across the scene; flagstones streaked dark with old stains.*
>
> *Character: A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert. but unmoving and face-down so the cloak covers the form.*
>
> *Lighting: cold moonlight key from upper-right, no warm fill — this scene is final and chemical, dim grey-blue throughout, a single deep red pool below the block.*
>
> *16:9 hero, low eye-level so the block dominates, flagstones fill the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDDEAD.

#### D2. `outcome-graveyard-rise` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *A misty cemetery at the hour before dawn, viewed from a low angle along a row of weathered standing tombstones: the player warrior is climbing out of a broken stone sarcophagus at center, one armored leg over the lid, the red cloak torn but whole, the iron dragon-pin still on the shoulder; mist crawls along the ground; a stark dead willow tree at left, a wrought-iron cemetery gate ajar at the back; pale grey-pink light bleeds along the horizon.*
>
> *Character: A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert. — face still in shadow under the hood, the figure unmistakably moving on its own.*
>
> *Lighting: cool pre-dawn blue key from the horizon, a single warm spark of pink along the topmost tombstone edges, mist diffuses every shadow.*
>
> *16:9 hero, low eye-level on the path between graves, the path itself runs through the lower third as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### D3. `outcome-red-dragon-victory` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Inside the Red Dragon's lair immediately after the kill, viewed from a high stone ledge: the great red dragon's head lies on its side at the foot of the gold mound, one gold eye half-closed, a deep wound just behind the jaw, blood running over coins and pooling on the magma-warmed stone; the player warrior stands at the apex of the gold mound, sword lowered, breathing, three-quarter from camera so the face does not read; behind, a tattered red banner falls from the cavern wall toward the body.*
>
> *Characters: A massive Western dragon, body the length of a longhouse, wings folded; oxblood-red scales overlapping like roof slate with copper highlights along the dorsal ridge, paler dusty-rose belly with banded ridges; long sinuous neck, broad horned skull with two backswept ram-style horns, gold cat-slit irises, a smoking nostril; mouth full of staggered ivory teeth; one foreclaw resting on a heap of looted gold; expression: ancient, irritated, immortal-bored. (dead, sprawled), A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert..*
>
> *Lighting: warm orange-red key from the magma below frame, the dragon's scales catch a final hot specular along the dorsal ridge, the rest fades into smoke-blue shadow.*
>
> *16:9 hero, slightly low eye-level so the warrior reads as silhouetted against the magma glow, gold mound fills the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### D4. `outcome-red-dragon-defeat` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Inside the Red Dragon's lair after the warrior's defeat, viewed from a low oblique angle: the player warrior lies fallen at the foot of the gold mound, sword fallen point-first into the gold beside the body, red cloak spread across the coins; the great red dragon's head looms in the upper third, one slit-pupil gold eye fixed down on the body with bored disdain, smoke trickling from one nostril; the gold mound is otherwise undisturbed.*
>
> *Characters: A massive Western dragon, body the length of a longhouse, wings folded; oxblood-red scales overlapping like roof slate with copper highlights along the dorsal ridge, paler dusty-rose belly with banded ridges; long sinuous neck, broad horned skull with two backswept ram-style horns, gold cat-slit irises, a smoking nostril; mouth full of staggered ivory teeth; one foreclaw resting on a heap of looted gold; expression: ancient, irritated, immortal-bored., A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert. (fallen, face hidden by cloak).*
>
> *Lighting: dominant warm orange-red key from the magma, the dragon's eye returns a hard hot specular, the warrior's body is mostly in deep red-orange shadow.*
>
> *16:9 hero, low eye-level so the dragon's head fills the upper third, gold mound fills the lower two-thirds as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### D5. `outcome-obsidian-victory-warrior` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *On the black sea-cliff at the moment of the Obsidian Dragon's death, viewed from a low oblique angle below: the obsidian dragon is collapsed on the cliff edge, her long neck draped over a black volcanic outcropping, the ember-red veins in her scales fading dim; the player warrior stands at the cliff edge in three-quarter silhouette against the full moon, the Old King's Blade lowered point-down beside the right boot, the red cloak whipping in the sea-wind; a single white seabird wheels past the moon.*
>
> *Characters: A long-bodied female dragon, leaner and more serpentine than the red, scales of polished black volcanic glass with thin veins of dim ember-red glowing along every seam; longer neck and a more delicate skull, four straight black horns swept back, single crest of black needle-spines down the spine; eyes a sorrowful pale gold; the silhouette reads female by elongation rather than ornament; mouth often closed; expression: grieving, patient, terrible. (dead, scales already cooling), A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert..*
>
> *Lighting: cold moonlight key behind the warrior, the dragon's ember veins offering a last fading warm glow as fill, no other warm light.*
>
> *16:9 hero, low eye-level looking up, the cliff edge runs through the lower third as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### D6. `outcome-obsidian-victory-mercy` — 16:9 — charm/marriage ending

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *On the black sea-cliff at the moment the Obsidian Dragon is spared, viewed from a low oblique angle below: the dragon's enormous head is lowered to within a few feet of the player warrior; the warrior stands at the cliff edge with the Old King's Blade not raised but planted point-down into the volcanic rock at his side, both hands resting on the pommel; the dragon's pale gold eyes meet the warrior's hidden face; her ember veins glow softly, no longer angry; the moon high behind her wing.*
>
> *Characters: A long-bodied female dragon, leaner and more serpentine than the red, scales of polished black volcanic glass with thin veins of dim ember-red glowing along every seam; longer neck and a more delicate skull, four straight black horns swept back, single crest of black needle-spines down the spine; eyes a sorrowful pale gold; the silhouette reads female by elongation rather than ornament; mouth often closed; expression: grieving, patient, terrible. (alive, neck inclined in something like grief or recognition), A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert..*
>
> *Lighting: cool moonlight key from above-behind the dragon, the ember veins offer warm secondary fill, a single warm catch-light in the dragon's eye where it meets the warrior's gaze.*
>
> *16:9 hero, low eye-level looking up, the volcanic rock fills the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### D7. `outcome-marriage-violet` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Outside Violet's cottage at golden hour: Violet stands on the porch in a simple cream-and-lavender gown holding a small bouquet of wildflowers; the player warrior (M) stands at the foot of the porch steps in clean travel clothes — the chainmail and weapons set aside on a stone bench at left — taking her hand; honeysuckle climbs the porch trellis behind them; an open ring-box on the porch rail; a few rice-grains drift through the air; in the deep background, the inn village half-glimpsed through the trees.*
>
> *Characters: A young woman in her early twenties, fair skin with a faint blush, long auburn hair half-up in a loose braid with the rest falling over one shoulder, hazel eyes, full lips, a small mole at the right corner of her mouth; wearing a cream-white peasant blouse pulled wide off the shoulders, a lavender bodice laced with black ribbon, a simple muslin apron; black velvet choker with a single small gold drop; carries either a foaming tankard or a stack of parchment menus; expression: warm, mischievous, alert. (in a gown rather than barmaid clothes), A young-to-middle-aged man, build lean and muscled, seen always from behind or in three-quarter profile so the face never reads (helmet down, hood up, or shadow across the eyes); chainmail hauberk under a sleeveless leather over-tunic dyed deep oxblood, a hooded cloak the same red on the shoulders fastened with an iron cloak-pin shaped like a stylized dragon, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; the player's face is intentionally never visible — the character is anonymous so the reader can self-insert. (without armor, seen three-quarter from behind, face still not reading).*
>
> *Lighting: warm golden hour key from camera-right, the cottage windows already glowing warm gold, soft cool fill from the indigo sky overhead.*
>
> *16:9 hero, eye-level at the foot of the porch steps, the porch path fills the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### D8. `outcome-marriage-barak` — 16:9

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures.*
>
> *Inside Barak's parlor at midnight, viewed across the green-felt card table: the table has been cleared and re-set as an altar — a single white silk runner, two tall white candles, a small open ring-box at center; Barak stands behind the table in his indigo brocade vest, a small smile, a single tarot card placed face-down on the runner as a wager; the player warrior (F) stands across from him in clean travel clothes — armor and sword set aside on a velvet chaise at right — extending her hand; the room beyond is dim walnut.*
>
> *Characters: A man in his late thirties, tall and lean, olive skin, glossy black hair tied at the nape with a leather thong, sharp jaw clean-shaven, single small gold hoop in the left ear; wearing a deep-indigo brocade vest patterned with black filigree over a black silk shirt with full sleeves cuffed in silver, charcoal trousers, polished knee-high boots; signature accessory: a deck of well-worn tarot-style cards in his right hand and a thin unlit cigarillo in the left; expression: amused, evaluating, never quite friendly., A young-to-middle-aged woman, athletic build, seen always from behind or in three-quarter profile so the face never reads; chainmail hauberk fitted over a corseted leather over-tunic dyed deep oxblood, the same hooded oxblood cloak with the iron dragon-pin, dark trousers, knee-high boots, a longsword in a black scabbard at the left hip; long auburn or black braid down the back; the face is intentionally never visible. (without armor, seen three-quarter from behind, face still not reading).*
>
> *Lighting: warm key from the two altar candles between them, soft cool fill from a single small high window at upper-right, deep walnut shadow elsewhere.*
>
> *16:9 hero, eye-level across the felt, the felt fills the lower foreground as negative space.*
>
> *Negative prompt: no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

### E. Monster archetypes (8, 1:1)

Each archetype anchors an entire family of named monsters in [src/lib/components/art/monsters/families.ts](../src/lib/components/art/monsters/families.ts). Use a single monster per archetype, framed as a 1:1 portrait centered against a vignette of its native habitat (cave for undead, woods for beasts, etc.).

#### E1. `monster-humanoid` — 1:1 — orc / bandit / knight archetype

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A waist-up portrait of a generic medieval-fantasy humanoid antagonist: a brutish armored figure with a craggy face, broken nose, single tusk visible at the corner of the mouth, deep-set angry eyes; wearing battered chainmail under a fur-lined leather cuirass studded with iron, a dented horned half-helm, holding a heavy notched broadsword resting on the right shoulder; background vignette of a stony hillside camp at dusk with smoke from an unseen fire. Lighting: warm orange firelight key from camera-left, deep cool indigo shadow on the right side. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### E2. `monster-beast` — 1:1 — dire wolf / cave bear archetype

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A waist-up portrait of a great natural predator: an enormous shaggy black-and-grey dire wolf with a torn left ear, yellow eyes catching the light, lips peeled back from yellowed fangs, leaf-litter caught in the chest fur; framed against a vignette of misty pine forest at dawn. Lighting: cool grey-blue key from above, soft warm fill from a low orange sunrise camera-right. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### E3. `monster-undead` — 1:1 — skeleton / wraith archetype

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A waist-up portrait of an undead warrior: a skeletal figure in tattered chainmail and a rotted black surcoat, hood torn open to reveal a polished bone skull with two dim blue points of light burning where the eyes should be, jaw hanging slightly open, both bony hands resting on the pommel of a notched ancient sword point-down between them; framed against a vignette of a fog-bound graveyard at midnight. Lighting: cold blue spectral key from the eye-glow itself, no warm fill, deep black void background. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### E4. `monster-dragonkin` — 1:1 — wyvern / drake archetype

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A waist-up portrait of a young wyvern: a smaller cousin of the great dragons, sleek leathery wings folded at the back, scales of green-black mottled with bronze, the long thin neck arched, slit-pupil red eyes fixed forward, jaws parted to reveal needle teeth, a single drop of saliva sliding from one fang; framed against a vignette of a shattered cliffside aerie at sunset. Lighting: dominant warm orange key from camera-right (sunset), cool indigo fill from camera-left. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### E5. `monster-magical` — 1:1 — imp / sorcerer / fey archetype

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A waist-up portrait of a small malevolent imp: leathery wine-red skin, two short backswept horns, glowing yellow cat-eyes, a wide fanged grin, leathery bat-wings spread half-open, both clawed hands cupping a sphere of crackling violet arcane fire at chest height; framed against a vignette of a midnight stone tower interior with floating motes of light. Lighting: dominant cool violet key from the arcane fire below frame, faint warm secondary from a brazier off-frame upper-right. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### E6. `monster-vermin` — 1:1 — giant rat / spider archetype

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A waist-up portrait of a cave-dwelling giant rat: massive, the size of a war hound, matted black fur, three rows of yellowed incisors, glistening pink-grey snout, beady red eyes, claws planted on a pile of gnawed bones; framed against a vignette of a damp dripping cave wall with luminescent mushrooms. Lighting: cool grey key from a single torch off-frame upper-left, soft greenish fill from the luminescent mushrooms below. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### E7. `monster-aberration` — 1:1 — slime / mimic / horror archetype

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A waist-up portrait of an aberrant horror: an amorphous gelatinous mound of translucent green ichor with three asymmetric milky-white eyes floating inside it, several tentacle-pseudopods reaching upward, half-digested coins and a rusted dagger visible suspended inside the body; framed against a vignette of a dripping black cavern floor. Lighting: cool sickly green key from inside the slime itself, deep black void background, faint warm sparks from the suspended coins. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

#### E8. `monster-plant` — 1:1 — treant / shambler archetype

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A waist-up portrait of a forest treant: a humanoid-shaped pillar of gnarled oak bark with two black knot-eyes glowing soft amber, mossy beard of hanging lichen, three thick gnarled fingers on each visible hand, small mushrooms and a bird's nest grown into the shoulders; framed against a vignette of a sun-shafted ancient forest interior. Lighting: warm gold key from a single shaft of sunlight from above-camera-right, cool moss-green fill from the surrounding forest. 1:1 square. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

### F. Frames and overlays (4, transparent PNG / seamless)

These assets exist outside `SceneFrame` — they decorate it. All four should be delivered with transparent backgrounds.

#### F1. `frame-wood-vertical` — seamless tiling, ~80×1080

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A single seamless vertical strip of dark stained oak plank with deep red-stained vertical wood grain, slight knots, hand-carved feel, edges very slightly chipped; rendered as a flat orthographic texture with no perspective so it can tile vertically without seam; transparent margins on left and right edges; the strip should read as part of a UI border, not a furniture piece. Lighting: even neutral diffuse, no directional shadow, the wood grain itself provides the only contrast. Aspect ratio approximately 1:13 (tall and narrow). no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing, no perspective, no scene, no figures, just the texture."*

Inspiration: LORDFRM1.

#### F2. `frame-wood-horizontal` — seamless tiling, ~1920×80

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A single seamless horizontal strip of dark stained oak with deep red-stained horizontal wood grain, the same material as the vertical frame, slight knots, hand-carved feel, very slightly chipped edges; rendered orthographically so it can tile horizontally without seam; transparent margins on top and bottom edges. Lighting: even neutral diffuse. Aspect ratio approximately 24:1 (long and short). no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing, no perspective, no scene, no figures, just the texture."*

Inspiration: LORDFRM3.

#### F3. `parchment-scroll-overlay` — transparent PNG, ~1024×512

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A single open parchment scroll seen straight-on, both ends rolled into tight wood-and-leather scroll-rods, the parchment itself unrolled flat across the middle of the frame, edges slightly torn and discolored, faint water-stains and ink-smudges around the borders — but the central writing area is completely blank for caption text overlay later (do not render any letters or symbols whatsoever inside the parchment); the scroll-rods at each end have small brass caps; rendered against a fully transparent background. Lighting: warm gold key from above-camera-left, soft warm fill from below as if lying on a candle-lit table. Aspect ratio 2:1. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: the scroll element used in LORDBANK and LORDFRST.

#### F4. `lord-logo-card` — 16:5, hero element on title screen

> *"Painterly digital fantasy illustration, oil-on-canvas finish with visible brushwork, soft cinematic lighting with warm candle/torch rim light against deep indigo shadows, parchment-toned palette, hand-drawn medieval feel, dramatic late-1980s BBS-game nostalgia reimagined for HD, no UI text, no watermarks, no signatures. A horizontal heraldic title plaque against a transparent background: a long carved dark-oak banner-shape with curling edges and a brass rivet at each corner, dominated by a stylized heraldic dragon — coiled, oxblood-red with copper highlights, gold cat-slit eye — wrapped around an upraised longsword in the center; gold acanthus-leaf filigree along the upper and lower edges of the plaque; the plaque has a clear central recess where the game's logotype will be set later (do not render any letters whatsoever — the recess must be empty parchment). Lighting: warm candle-gold key from above-camera-right, hard specular highlights on the brass rivets and the sword-blade, deep oxblood shadows in the dragon's coils. Aspect ratio approximately 16:5. no modern objects, no anachronisms, no text overlays, no captions, no UI chrome, no anime stylization, no chromatic aberration, no DSLR bokeh, no neon, no plastic skin, no photo-real faces, no contemporary clothing."*

Inspiration: LORDHEAD reimagined.

---

## Production Workflow

1. **Pick a scene block** from §III.
2. **Copy any prompt block directly** from §III and paste it into your image model with no additional substitutions.
3. **Feed the resolved single-paragraph prompt** to your image AI of choice. If the model accepts a reference image, attach the cited Ripterm original from the project's `assets/` folder for composition cues (do not ask the model to copy it — just look at it).
4. **Save the result** as `static/scenes/<id>.webp` (banners + heroes), `static/portraits/<id>.webp` (NPCs), `static/monsters/<id>.webp` (archetypes), `static/frames/<id>.png` (transparent overlays).
5. **Wire the asset** by replacing the matching SVG component under [src/lib/components/art/](../src/lib/components/art/) with an `<img src>` of the new file. The existing `SceneFrame` accepts both the SVG and a raster swap with no other code changes.
6. **Optional state variants:** see `docs/art-prompts.md#IV` for the catalog of stage-aware scenes already wired in code (town-square day phases, forest dragon-kill stages, dragon defeat states, smith forge stages, healer wound stages, inn day-progress stages, Violet's cottage romance stages, Barak's house romance stages, and the procedural class banner on the Stats page). Most variants ship as CSS overlays on the existing PNG; only `violets-cottage` has dedicated `-b` / `-c` / `-d` PNGs today.

## Asset Count

| Section | Count |
|---------|-------|
| §III.A Locations | 24 |
| §III.B NPC Portraits | 12 |
| §III.C Plot-point cutscenes | 7 |
| §III.D Outcome scenes | 8 |
| §III.E Monster archetypes | 8 |
| §III.F Frames & overlays | 4 |
| **Total** | **63** |

State variants (`docs/art-prompts.md#IV`) reuse the assets above except for `violets-cottage`, which ships dedicated `-b` / `-c` / `-d` PNGs for the four affection stages.