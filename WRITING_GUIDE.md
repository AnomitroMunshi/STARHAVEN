# Starhaven Writing Guide

Every rule you have given for chronicles, arcs, cards and lore, in one place. The voice rules for wiki, unit and codex entries are in `INSTRUCTIONS.md` → "Tone, Style & AI Writing Persona".

---

## 1. How a chronicle reads

- **Plain, easy English.** Short sentences, everyday words, no showy literary phrasing.
- **Hook first.** Open with two clear lines: who, where, what's wrong.
- **Stakes early.** Say what can be lost before the trouble starts.
- **Explain lore terms** the first time they appear.
- **One point of view per scene.** Scenes are separated by a line with only "—".
- **One clear turning moment**, then a **short ending line that lands**.
- **Keep every name and canon fact.** Only polish chronicles tagged "Draft".
- **Footer:** a Classification line, "Filed Year ####", then "— Archivist Senna Ash, Starhaven Royal Athenaeum".

## 2. Tone checklist (run it on every arc before calling it done)

- [ ] Dark fantasy
- [ ] A bit of comedy
- [ ] Reactions and cheering (B-roll: soldiers, enemies, townsfolk, small human moments around every big beat)
- [ ] Top-class action sequences
- [ ] Wow moments people would clap at
- [ ] Intrigue and mystery
- [ ] Adventure
- [ ] Magic
- [ ] At least one real one-on-one duel (mage vs mage, melee vs melee, ranger vs ranger, mage vs sword-and-shield…)
- [ ] Epic battles
- [ ] Tear-jerking emotion
- [ ] Some blood and gore
- [ ] **Injuries on Starhaven's own side.** Named people get hurt (broken bones, wounds, scars that last). Heroes win at a cost.
- [ ] A small human thread planted early (a child, a promise) and paid off at the end
- [ ] Every named warrior and unit gets a limelight beat; the featured nation gets a set-piece of its best fighters
- [ ] Cavalry and bodyguards get real scenes when present. A bodyguard's scene is a fight with skills used and a cost paid, not a pose.
- [ ] If Rayden is present he fights **on the page** at his real power level: Dawnpiercer and shield, Kingsbane, the Vossfang chain, Onslaught (revolver / hybrid / scatter), Temporal Frenzy, Wall-Climber. Never summarise his duel, and never write him nearly killed by an ordinary champion.

In the hand-off, say how each item is covered, and say plainly which ones a story leaves out (a council or a solo origin story may have no battle).

## 3. Writing an arc (research first)

1. **Read before writing.** Use `STORY_TLDR.md` instead of the chapters. Then read the cards of every named character (abilities, weapons, mounts, **pronouns**), their units in `starhaven-unit-wiki.html`, and the chapters or chronicles the arc touches.
2. **Summarise the plan and recommend first** when the arc is big or the user asks for ideas.
3. **Read `UNIT_COVERAGE.md`** for the arc's unit list before outlining. Plan a scene for each listed unit or say why it doesn't fit.
3b. **Rayden goes only to turning points (user, 2026-12-20).** He is the King, not a field commander. He goes in person only for crown-level matters: a new war, a royal treaty, or something only he can do (Dawnpiercer against the Void). Every other arc is led by someone else (Veyra, a field marshal, the navy, one of the Eleven), and they carry the fight and the hard calls themselves. At most he appears briefly from far away: reading reports at Starhaven, or sending one order. His bodyguards (Daven, Caedran, Elyndra, Bramm) stay with him; give their kind of scene to Solo Legends or units whose real skills fit the place (example: the Silver Isle War uses Lyss Anven, Garek Tyrant, Esmat Deepwake and Wanjira Saltglass). Never use his absence to hint at his death.
4. **Choose armies deliberately.** Don't default to the Eleven's personal armies. Use Rayden's forces, Rhegar's Command units, the field armies, garrisons, artillery, navy, the Grey Rite, the Ashen Guard… and say in the story why that force was sent.
5. **Unit sizes:** a unit's wiki total is its paper strength. Abroad, units go as detachments unless it's a large-scale war abroad. At home they can fight at full strength. Honour guards, bodyguards and hired companies go whole.
6. **Battles at a fort:** read its Atlas card (population, military) and every unit stationed there. Every army there must appear, or the story says why not.
6b. **Healers, mages and Void units always go (user, 2026-12-04; Winter Council order Six).** Every war and every army sent out takes three things: mage-healers and medics (Ashen Guard Combat Healers, Mercy Riders, field surgeons, or the army's own Field Healers); battlemages (the field army's own mage company, under Dael Ashe's exams, or units the commander already has, such as Rhegar's Drakekin Pyromancers and the Runebreakers embedded in every field army; borrow from the heavy reserve, the Ninth Sky Battlemages or Kai's Arcane Artillery Corps, only when nothing closer fits); and a Void-specialist unit (a Grey Rite Vigil Cell, Runebreakers, Veil Hunters, Ashen Exorcists, whichever fits). Give each a scene and say why that one was picked. The mages' first cast is defensive.
7. **Respect doctrine limits.** For example, the Guardians wake once, against a single target.
8. **Solo legends:** use several, each matched to the enemy their kit counters.
9. **Use the setting:** real Atlas places, terrain, weather and landmarks. Check the map first (see §8).
9b. **Field bosses roam (user, 2026-12-05).** Field bosses and other open-country beasts in the Bestiary are not kept in dungeons. Any arc or chronicle that passes through their ground can have one attack: a column on the road, a camp, a patrol, a caravan, a ship. Check the Bestiary entry for where it lives, how it fights and its weakness, and let the fight cost something. Zone bosses stay in their dungeons.
10. **Check a unit's earlier appearances** before giving it an origin story.
11. **Timeline check** against chapter dates and other chronicles. Then fix every card or lore line the arc contradicts ("never tested", garrison sizes…).
12. **Allies:** don't add allies the user has rejected.

## 4. After an arc (the card-update step)

- **New named characters get a card and a portrait prompt.** Skip the dead and names that only appear in a song or list, unless asked.
- **Skills pass:** every featured non-civilian gets the Eleven's structure: attack (active), defense (active), passive, ultimate. Keep the good existing skills. Civilians (Guild & Citizens, Court & Scholars) are skipped.
- **Quotes:** every card has one. Prefer a real line from a chapter or chronicle; otherwise write one in their voice.
- **Dummy Legends graduate** when a story uses them: move the card to Allied Nations / Known Enemies, drop "dummy-" from the id, keep a nation tag at `tags[1]`, and fill it out like a full card.
- **Update:** `STORY_TLDR.md` (a line in "After the chapters" plus "Open threads"), `starhaven_idea_vault.md` (mark it done, note open threads), `UNIT_COVERAGE.md`, `NAMES_USED.md` (`node tools/names_used.js`, and add chronicle-only names by hand in its last section), `APPEARANCES.md` (`node tools/appearances.js`).
- **The Starhold Crier:** add only what the public could know. Never anything sealed, secret or private.

## 5. Names

- Draw first names from **cultures all over the world**, not just Nordic or European.
- **No shared first names and no look-alikes** (Lyra/Lyria, Thea/Theo). Check `NAMES_USED.md`, then grep both wikis and the roster `.md` files.
- **Never rename chapter names.**
- Only Vorn Ashcaller is "Vorn". Only the two chapter Miras (Mira Vorn, Mira Voss) are "Mira".

## 6. Characters and peoples

- **Pronouns:** check the card (and the portrait) before writing. Nyx Ravel and Sorvane Nullis are he. Aruksha and Kaalahi are she. Renzo Fal is she.
- **Vampires and werewolves are hard to kill (user, 2026-12-04):** ordinary wounds close in a breath. They die to silver, beheading, the heart, fire, or (vampires only) the sun. Starhaven soldiers who fight them carry silver: bolts, rounds, washed blades, studded hammers. Karvossa's own weapons are silver-free, so Starhaven's silver stays on its own side of a shared line.
- **Dwarves are warriors:** rune-forged plate, named rune weapons, lords fight at the front, oaths, grudges, shield-walls, gyrocopters and guns. Use Warhammer III archetypes only, never its names. **Women dwarves have no beards.**
- **Races by place:** read the Compendium → Peoples → "Who lives where" table before image prompts. The kingdom is mixed, so no all-human casts.
- **Magic is everyday:** give places and scenes a natural touch of magic (mana lamps, rune doors, mages at ordinary jobs). "Magic and science, but medieval": iron, brass, stone, runes, crystal, never modern-looking.
- **Relationships:** Rayden's partners are Vespera and Ilyana (polygamy is allowed). Torak and Elysia are secretly dating; only Lyria suspects.

## 7. Images and songs

- Prompts still say "Save as <name>.png" (posters and bestiary .jpg). After saving new images, run `python tools/optimize_images.py`: it makes the `.webp` the site uses and moves the original into `_originals/` (git-ignored, on this PC only). **Every image link in the wikis points to `.webp`** (`starhaven_chars_image/<id>.webp`), never .png or .jpg. GitHub Pages allows about 1 GB per site.
- Every prompt uses the house photoreal preamble, plus a **"Magic:"** line asking for subtle visible magic. **Never portals or rift gates** in images.
- **Ballads rhyme in couplets** (AABB), with short even lines and a dark-fantasy medieval feel in both words and instruments. Add the mp3s to BALLADS.

## 8. Canon, timeline and map

- **Order of authority:** the chapters win for story events (who did, built or invented what); then the unit wiki for units; then the main wiki for everything else. Fix the card to match.
- **The wikis show the kingdom about 10 years after the last chapter.** Wiki-only things are not lore gaps.
- **The Kingdom plan is the only map.** Read MP_GEO / MP_NAT / lanes and WORLD.COORDS (units × 1.25 = miles) before giving a place a role or adding a site.
- **The Vrak Isles are covered by the chapters.** No chronicles are set there (the flying fortress may appear elsewhere).

## 9. Lore reveals: hint, don't explain

- **Never reveal what the Sundering or the Void itself is.**
- Big answers are saved for later arcs (vault §0s). **The Elderwood Arrives:** the Void-cleaning grove, Saoirse, Seraphine as "Mother". **The Windward Reaches:** the surviving Vrak who grow the eastern herbs, and possibly Cain's and Elysia's origins. Earlier stories only hint.
- Partial answers only. Leave the mystery open, and keep a cost on every power (curse lines, identity fragments, grey stone).

## 10. Themes running through 1059–1061

- **Starhaven turns cautious.** Each closing door answers a real wound: Open Visa checks, the King's secret schedule, crystal sales limited, one per household serves. A voice should ask the reverse question: is Starhaven becoming what it left? Leave it open.
- **"Ready enough, not fully ready."** The Council's fixes are shown being built and failing before they work.
- **The kingdom in motion (user, 2026-12-05).** Every chronicle set in 1060 up to get-ready Part 2 shows 1–3 short background beats of the build-up, even when the story is about something else. Pick ones that fit the place and the date, and show a cost or a hitch. Use only beats the vault has decided (§0q, §0c2):
  - armies changing bases: the Third settling into Eastlamp; companies of the Fourth marching south to Goldwake; Ironmane Fields riders posted to Saddlestone
  - the Fifth forming under acting commander Fyodor Lazarev (farm recruits, short of sergeants)
  - building: Renzo Fal's Southern Line from Sugarbrook (falling behind) and the Frontier Road; the new rift gates; Ironpass's military gate in the second ring; the dunes fort; Karath camels for the Sandwake Riders
  - the cautious kingdom: papers checked twice, Open Visa checks, one-per-household call-up notices, fewer foreign crystals
  - the Nullborn climbing Ironpass's second ring every day
  Good places for them: a commander's desk, a station, a quay, a tavern, a letter, the reason a unit is or isn't available.
