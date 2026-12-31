# Bow: skill design and combat reference (issue #82)

**Status: approved and implemented.** Proposed 2026-12-28 against `main` at `c7c031b`, approved the same day, ported on 2026-12-29 to `main` at `60bc932` (which added the Bowgun class and new guard, dodge and hit-stop rules).
Parent: #54. Sections 2 and 3 record the research; sections 4 to 9 describe what was built.

Labels used throughout:
- **Seen**: visible in the supplied videos (stills, up to 8 frames per second).
- **Source**: stated by a community reference listed in section 8.
- **Read**: an interpretation of what was seen.
- **Proposed**: our design. Not a Toram rule.

## 1. Approved decisions

1. **Marksman became Bow.** The id stays `marksman` so saved loadouts survive. Bowgun is its own class and was not changed.
2. **The normal attack is a real arrow.**
3. **The roster in section 4**, in that order.
4. **Jumping and air shots are our invention.** No Toram source read describes them, apart from Vertical Air's name and dodge.

## 2. Audit of the Bow before this work (`c7c031b`)

| Item | Now | Problem |
|---|---|---|
| Class | `marksman`, "Piercing shots and spacing"; only the Arrows sub-weapon | Stands for both Bow and Bowgun |
| Normal attack | Instant hit at range 110 (`Match.autoStrike`), animated as a bow shot | Not a ranged class |
| `pierce_shot` | 16 MP, 83 damage, 14f startup, piercing | Usable. Needs its own look |
| `volley` (Rain Volley) | 36 MP, 4 arrows of 47 | Flat repeat of Piercing Shot. Replace with Arrow Rain |
| `arrow_shot` | Arrows sub-weapon skill, 12 MP, 55 | Shared with Sword, Halberd and Mage. **Do not change under #82** |
| AI combos | 3 presets built from those three skills | Must be rewritten with the roster |
| Pose | One `SHOOT` swing: feet still, draw arm only | Every shot looks the same |
| Projectiles | Horizontal only (`vx`), fixed height | Cannot aim up, down or arc |
| Cooldowns | The game has none | MP and charge are the limits |
| Sound | `main` has no audio system | Sound needs a shared layer first (section 6) |

Balance warning: AI-versus-AI runs put Marksman at 72% (`docs/combo-system.md`) and 60% (`docs/balance/class-audit-results.md`). These are simulations, not player results, but the rework should not simply add damage.

## 3. Reference videos

Files supplied by the project owner, not in the repository. Times are approximate. Damage and MP values on screen are endgame numbers and are not a basis for ours.

| Video | Time | Seen | Read |
|---|---|---|---|
| A `09-46-55-bow-cross-fire` | 0.0-6.5 s | "Snipe" label, white sphere flash, "Power Charge" counting from 0.93 to 0.00, then a log line: 3,070,094 damage with Snipe | Snipe is a charged, single big hit |
| A | 7-11 s | "Kairiki Ranshin" label, orange ground aura, a red number beside the player | A self-buff from another tree, with an HP cost |
| A | 11.5-21 s | "Cross Fire" label; large pale green circles with square glyphs on both sides; chat "Fire!!"; log: "Combo 3 Smite!! Damage +50% MP Cost x2", then 25,386,432 damage with Cross Fire. "Decoy Shot" ticks of 32,557 in the same log | The release cast. Charge was built before the clip reached this point |
| B `09-48-39-bow` | 0.3-3.5 s | "Retrograde Shot": crouch, then the body slides away from the target while arrows land; white sphere at the target turning yellow-green | Backward step while firing |
| B | 4-16 s | Kairiki Ranshin, "Arrow Rain", "Godspeed Wield" | Arrow Rain's own effect is hidden under the buff aura |
| B | 16.5-20 s | "Spread Shot", burst near the caster, then "You don't have enough MP" | The skill's behaviour can't be worked out from this clip |
| C `09-50-10-bow` | 0-9 s | "Arrow Rain", then "Satellite Arrow"; log lines for Retrograde Shot, Decoy Shot, Demonic Pact; a green-yellow sphere around the caster | Satellite Arrow keeps landing while other actions happen. The sphere can't be attributed to one skill |
| D `09-52-34-bow` | 0.5-4.4 s | "Cross Fire": white rings on the ground, a star at the bow, then a white pillar | The load cast (first press) |
| D | 4.5-17 s | "Godspeed Wield" three times, aura white-cyan then yellow; movement out of a red boss zone | Stacking speed buff |
| D | 18-27 s | "Decoy Shot": a white snowflake-like ground glyph, a charge bar, then a translucent lilac figure standing ahead | The decoy appears after a short cast and stays |
| D | 28-41 s | "Focus", "Quick Aura", "Kairiki Ranshin", "Detection" (wide blue ring), then out of MP | Setup buffs before a damage cycle |
| E `09-54-59-bow` | 0-13 s | "Vertical Air" label, the character airborne around 6.5 s, repeated "Miss" | An evasive attack. Raid effects hide the motion |

**Shared effect:** the large white sphere with a horizontal flare appears at the start of Snipe, Cross Fire, Focus and others. Read: it is a generic activation effect, so it should not become any one skill's identity.

**Not analysed:** the audio tracks.

**Combo system note:** the log in video A shows Smite as "Damage +50% MP Cost x2". `docs/combo-system.md` says the MP doubling was removed in 2020. The footage may be older or the doc may be wrong. Raise with the combo owner; #82 does not change it.

## 4. Roster

MP: 10 here equals 100 in Toram. Frames are at 60 per second. **These are our numbers, not Toram's. They are rule-tested and AI-simulated, not playtested by people.** Current largest single skill in the game, for scale: Divine Slash, 291.

| Priority | Skill | Role | MP | Startup / recovery | Damage | Main counter |
|---|---|---|---|---|---|---|
| P1 | Normal attack (arrow) | Sustain, MP gain | 0 | 14 / in the 48f cycle | 16 (was 22) | Jump or dodge it |
| P1 | Piercing Shot (revise) | Core poke | 16 | 14 / 18 | 83 | Jump it |
| P1 | Retrograde Shot | Movement | 22 | 10 / 26 | 50 | Punish the landing; corner the Bow |
| P2 | Cross Fire | Burst | 20 load, 0 release | release 24 / 34 | 100 / 160 / 220 | Hit during charge; jump the line |
| P3 | Arrow Rain (replaces Rain Volley) | Area denial | 30 | 20 / 24 | 5 x 24 | Leave the marked ground |
| P3 | Snipe | Armor Break setup | 30 | 45 / 30 | 100 | Interrupt the long aim |
| P3 | Satellite Arrow | Delayed pressure | 30 | 16 / 18 | 3 x 50 | Watch the marker and move |
| P4 | Decoy Shot | Deployable | 30 | 36 / 12 | Weak arrows | Destroy it or leave its range |
| P4 | Vertical Air | Evasive counter | 30 | 4 / 26 | up to 3 x 35 | Bait it, punish the fall |

### Skill behaviour

**Normal attack.** Built: an arrow projectile, reach 320 px. Damage is lowered because safety goes up. Restores 6 MP on hit, as now.

**Piercing Shot.** Unchanged numbers. New draw, release and trail.

**Retrograde Shot.** Source: Bow only, fires while moving back, marks the target, and holding forward fires without stepping back. Built: slide about 120 px back; a hit marks for 5 s; arrow hits on a marked foe deal +10%. No invincibility. Against a wall there is no retreat.

**Cross Fire.** Source: two casts; the first starts a charge of up to five levels, being hit stops it (and removes it at zero levels), the second fires a line and costs nothing. Charge times are 1, 2, 5, 10 and 17 s. Proposed for short rounds: three levels at 1.5, 3.5 and 6 s. The Bow moves freely while charging. A hit freezes the level until release, and removes the buff at level 0. Pressing at level 0 does nothing and keeps the buff. The Bow version uses the same charge system as the Bowgun's Cross Fire (ids `bow_cross_fire` and `bow_cross_fire_release`), with `stops: true` for the freeze-on-hit rule. The charge does not expire otherwise, and is lost on knockout. The release shows an aim line during its 24f startup. The line can be jumped.

**Arrow Rain.** Source: arrows go up and fall at intervals; a bow gives more hits, speed and radius. Built: the circle is fixed where the foe stood at cast, radius 90 px, first hit after 30f, then every 12f. The Bow is free after recovery while it falls.

**Snipe.** Source: charged, long range, inflicts Armor Break, sharper with a bow. Built: 45f aim that any hit cancels (MP is spent); Armor Break for 5 s.

**Satellite Arrow.** Source: strikes from high up after a delay; later hits come faster; Focus makes it land sooner and re-aim. Built: Focus is folded in. A marker follows the foe for 40f, locks, and strikes 20f later; three strikes, each re-aimed, the next two quicker.

**Decoy Shot.** Source: a clone that fires normal attacks and, with Cross Fire, adds a hit. Built: one at a time, 8 s, 1 HP, fires an 8 damage arrow every 60f at the foe, restores no MP. A Cross Fire release adds one 40 damage line from the decoy, which also takes Smite if the release has it.

**Vertical Air.** Source: Bow only, combines evasion and counterattack, invincible on activation, up to three hits, more with distance. Built: leap up and back, invulnerable for the first 18f only; 1 arrow close, 2 mid, 3 far, fired downward. Full recovery on landing, so it cannot be chained for safety.

### Left out

| Skill | Why |
|---|---|
| Godspeed Wield, Quick Aura, Kairiki Ranshin, Demonic Pact | Buffs from other trees. Motion speed and HP trading would blur class identity |
| Focus | Folded into Satellite Arrow |
| Quick Loader | A second way to charge Cross Fire removes its counterplay. Revisit if charge is too slow |
| Detection | Built on monster aggro, which PvP lacks. Its automatic Decoy Shot is an idea worth keeping for later |
| Spread Shot | Behaviour not confirmed. Needs angled projectiles |
| Parabola Cannon, Vanquisher, Bullseye | Later candidates. Keeps the first roster small |
| Twin Storm | Bowgun only (Source) |
| Ailment shots, traps, Sunrise Arrow | The game lacks the ailments they rely on |

## 5. Combos and activation

General rules, from the existing combo system: the player presses the opener by hand; with Chain ON the preset's other skills follow by themselves; a skill appears once per combo; being interrupted or short of MP ends the chain. No new automatic triggers were added, and no skill requires a previous hit.

| Skill | Activation | Needs a target | If the Bow is hit | Combo slot |
|---|---|---|---|---|
| Normal attack | Automatic when idle in range, or `V` | Foe in range | Cancelled | No |
| Piercing, Retrograde | Manual or chained | No; fires ahead | Cancelled if interrupted | Any |
| Cross Fire | Manual or chained; load or release depends on the buff | No | Charge stops | Any, once |
| Arrow Rain, Satellite | Manual or chained | Aimed at the foe | Cast cancelled; what already launched still lands | Any |
| Snipe | Manual or chained | No | Aim cancelled | Any |
| Decoy | Manual or chained | No | Cast cancelled; a placed decoy stays | Any |
| Vertical Air | Manual or chained | No; faces the foe | Invulnerable early, open later | Any |

Movement: skills do not read walking input, except holding forward on Retrograde. A lost target does not arise in a one-on-one arena; line shots fire where the Bow faces.

Example combos (MP and damage from `comboStep`, assuming every hit lands):

| Combo | Sequence | MP | Damage | The choice it offers |
|---|---|---|---|---|
| Poke and step out | Piercing > Retrograde (Consecutive) | 28 | 128 | Cheap, safe spacing |
| Break and burst | Snipe > Cross Fire at level 3 (Smite) | 30 + 20 to load | 430 | Needs 6 s of charge and a long aim |
| Zone | Decoy > Arrow Rain (Consecutive) > Satellite (Consecutive) | 60 | 228 + decoy | Takes space, spends most of the MP |
| Get off me | Vertical Air > Retrograde (Consecutive) | 42 | up to 150 | Escape that leaves the foe far away |

The AI presets are in `src/data/aiCombos.ts`. The computer-controlled Bow itself picks skills one at a time (`AIController.bow`) and does not use them.

Cross Fire's release is free, so a Smite on it is the obvious abuse. Watch the 430 case in playtests.

## 6. Visual and sound direction

Game scale: a fighter is small on screen, so each skill gets **one colour, one shape and one sound** that read at a glance. No full-screen flashes. Effects never cover the opponent's telegraph. Toram's Vertical Air footage is the example to avoid.

| Skill | Colour | Projectile and particles | Impact | Body motion | Sound |
|---|---|---|---|---|---|
| Normal arrow | Wood and off-white | Thin arrow, very short streak | Small splinter spark | Nock, draw to cheek, release, arm follows back | Soft string snap |
| Piercing Shot | Ice cyan (as now) | Long needle head, two thin wake lines | Narrow burst out the far side | Low front knee, hips turn into release | Tight twang, rising whistle |
| Retrograde Shot | Yellow-green (video B) | Short arrows with curved ribbons trailing the retreat | Leaf-shaped shards; mark glyph on the foe | Hop back off the front foot, shoot mid-slide, skid to a stop | Two quick snaps, scrape |
| Cross Fire load | White to mint (videos A, D) | Ground rings; one pip per level lights around the bow hand | None | Stance drops; bow hand glows while walking | Hum stepping up a pitch per level; chime at max |
| Cross Fire release | White core, mint edge, gold sparks | Square-glyph circle behind the bow, thick beam with a spiral edge | Cross-shaped flare | Wide stance, long full draw, hard recoil slide | Draw creak, deep release, layered boom |
| Arrow Rain | Amber | Volley fired upward; arrows fall on a ground circle and stick briefly | Dust puffs | Lean back, bow to the sky, three fast releases, hold | Upward volley, patter of hits |
| Snipe | Pale white with a red aim dot | One heavy arrow, thin sight line | Single sharp star, armor shards | Kneel, long still aim, small breath | Heartbeat-like tension, dry crack |
| Satellite Arrow | Gold on deep blue | Shot straight up; shrinking reticle; a vertical shaft of light | Ground star | Quick skyward shot, then lower the bow | Launch, silence, high whine, thud |
| Decoy Shot | Lilac (video D) | Translucent copy of the fighter, drifting motes | Dissolves into motes | Plant an arrow, step through it | Glassy shimmer, muted shots |
| Vertical Air | Teal | Feathers and a rising spiral; arrows angled down | Small ground puffs | Spring, tuck, invert slightly, fire down, land on one knee | Air rush, rapid snaps, soft landing |

Timing per skill: anticipation is the startup frames in section 4 (the pose must be readable there), execution is the release frame where the sound and projectile start together, recovery is a visible lowering of the bow. The Bow adds no hit-stop; `main` now pauses only on a few named hits.

**VFX pass (2026-12-29).** Refined 2026-12-30 with a third spark colour and per-skill particles: see [the research document](bow-animation-and-vfx-research.md#4-vfx-resonance-and-dissonance). "Resonance and dissonance" is read here as: each skill has a main colour and evenly repeated shapes that hold it together, plus a clashing accent in off-beat shapes that cuts against it. Every effect is layered: dark underlay, colour, white core. Palettes are in `src/render/fx/bowLooks.ts`; this table supersedes the colour and particle columns above.

| Skill | Main / accent | Trail in flight | Release and impact |
|---|---|---|---|
| Normal arrow | Wood gold / orange | Short ribbon with dashes | Small ring; splinter cross |
| Piercing Shot | Cyan / magenta on indigo | Two-strand helix, arrowhead chevron | Standing rings; cones out of the far side |
| Retrograde | Lime / violet | Crescents opening backwards | Backward chevrons; two diamonds turning against each other |
| Cross Fire | Mint / crimson | Wide twin helix with turning cross glyphs | Glyph circle, four-point star, jagged red ring |
| Arrow Rain | Amber / blue | Falling arrows with blue streaks | Upward fan; ground ring and spikes |
| Snipe | Ice white / red on black | Hairline with red jitter and range ticks | Lock-on reticle that closes and cracks |
| Satellite Arrow | Gold / royal blue | Stacked orbit rings | Gold shaft with blue fringes; hex sigil |
| Decoy Shot | Lilac / acid green | Broken, offset slices | Glitch slices; scan lines on the decoy |
| Vertical Air | Teal / orange | Feather barbs | Turning triangles; six-point burst |

## Animation references (RigMuse)

The current five-phase animation, later clips, VFX direction and before/after footage are in [bow-animation-and-vfx-research.md](bow-animation-and-vfx-research.md).

Searched RigMuse's motion library on 2026-12-29 (about 600 matches for "archer") and posed 12 frames from seven clips side by side: design "Bow motion references (issue 82)". Clips: `Bow_Draw_Arrow_66052`, `Bow_Shot_Follow_Through_71764`, `Bow_Draw_Up_26832`, `Bow_Release_Up_88052`, `Archer_Arrow_Draw_Attack_24091`, `Bow_Shot_Leap_40888`, `Bow_Air_Shot_Release_17938`, `Backward_Run_Bow_Aiming_39620`. Only these still frames were studied; no motion data was imported.

| Seen in the clips | Applied to |
|---|---|
| After a big shot the string arm opens out behind | Release pose of every skill except the normal shot, which stays compact |
| Power shots sink into a long lunge | Piercing Shot, Snipe, a wider Cross Fire stance |
| Skyward shots arch the back over the rear leg | Arrow Rain, Satellite Arrow |
| Air shots tuck one leg and trail the other | Vertical Air |

**Not done:** issue #54 also asks for references from Genshin Impact, Wuthering Waves, Honkai: Star Rail and similar games. None were studied.

**Sound:** all cues are generated in code (`src/audio/sound.ts`), so there is nothing to license. Each cue is limited to two overlapping copies. `M` mutes unless that key is already bound. Nobody has listened to the cues yet. If #61 brings its own audio module, the two should be merged.

## 7. Where it lives

| Area | Files |
|---|---|
| Skill data | `src/data/skills.ts`, `classes.ts`, `fx.ts`, `skillIcons.ts`, `aiCombos.ts` |
| Rules | `src/core/Match.ts`, `Fighter.ts`, `types.ts` |
| AI | `src/input/AIController.ts` |
| Poses, markers, effects, sound | `src/render/bow.ts`, `BowViews.ts`, `fx/bowFx.ts`, `fx/bowLooks.ts`, `fx/bowTrails.ts`, `src/audio/sound.ts` |
| Tests | `scripts/bow-test.ts` (`npm run test:bow`) |

## 8. Sources (read 2026-12-28)

- Coryn Club, Shot skills: https://coryn.club/skill.php?tree=Shot (a stored copy)
- Coryn Club, Hunter skills: https://coryn.club/skill.php?tree=Hunter (search excerpts only; the page would not load)
- Toram Online Lexicon, Shot tree (2020, so numbers may be out of date): https://toramonlinelexicon.blogspot.com/2020/06/shot-skill-tree.html
- Namu Wiki, Shot skills (Korean, translated): https://namu.wiki/w/%ED%86%A0%EB%9E%8C%20%EC%98%A8%EB%9D%BC%EC%9D%B8/%EC%8A%A4%ED%82%AC/%EC%8A%9B%20%EC%8A%A4%ED%82%AC
- DCInside Toram gallery, bow guide (Korean, excerpt): https://gall.dcinside.com/mgallery/board/view/?id=toramonline&no=40298
- Iruna-online Shot skills: https://iruna-online.info/toram/skills/shot_skills
- Coryn Club build note on combos: https://coryn.club/skill_simulator.php?code=28022681bffe3df11b
- Official forum, "Why is Bow so much better?": https://toramonline.com/index.php?threads/why-is-bow-so-much-better.52140/
- Official news, Hunter skills (2023-05-25): https://en.toram.jp/information/detail/?information_id=8173
- Earlier repo research: `docs/balance/class-audit-references.md`

**Gaps:** no Naver Cafe page came up, a Reddit search returned nothing relevant, and no videos beyond the five supplied were watched.

## 9. Implementation status and test results

All eight skills and the arrow normal attack are built.

**Checks on `main` at `60bc932` plus this change:**
- `npm run build` passes.
- `test:bow`, `test:combo`, `test:defense`, `test:hitstop`, `test:soul` and `test:bowgun` pass.
- `test:mage` has 5 failures (Magic Barrier). The same 5 happen on `main` without this change.
- Every skill was captured in the running game and the frames checked by eye.

**AI-versus-AI simulation** (`scripts/balance.ts`, 200 matches per pair, 8400 in total):

| Bow win rate against | Katana | Sword | Two-Hand | Halberd | Mage | Bowgun | Overall |
|---|---|---|---|---|---|---|---|
| Before | 70% | 69% | 55% | 39% | 3% | 27% | 41% |
| After | 100% | 29% | 91% | 51% | 4% | 3% | 46% |

Average match length across all classes went from 63 s to 73 s.

The overall rate is close to before, but **several matchups are far more lopsided**: Bow beats Katana and Two-Hand Sword almost always and nearly always loses to Bowgun. This comes from AI play, so it says little about two people, but it needs playtests before the numbers are trusted. Against Bowgun, constant fire keeps breaking the Cross Fire charge before level 1; switching off the AI's charging and Snipe there did not help.

**Known limits:**
- Custom hotbars saved earlier do not show the new skills until the player adds them.
- A combo with a Cross Fire follow-up, used when nothing is charged, starts the charge and spends that slot's tag (Magic Cannon behaves the same way).
- No independent code review.
