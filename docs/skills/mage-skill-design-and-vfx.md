# Mage skills: audit, visual proposals and implementation (#52, parent #54)

**Status:** gameplay changes are implemented. **The new visuals are a proposal awaiting review**; the game still draws the old effects.

## 1. Audit (before this change)

| | Magic: Impact | Magic: Lances | Magic: Storm | Enchanted Barrier |
|---|---|---|---|---|
| Behaviour | Pulse on both sides, flinch, halves next MP | 3 bolts, 9 frames apart from frame 24 | 4 hits over 40 frames, Mage locked in the cast | 10 s limit; soaked 100% of projectiles, 50% of melee |
| Animation | Crouch, then rise with arms out | Staff overhead, then levelled | Staff spin, arm forward | Staff raised, then planted |
| Effects | Two expanding rings and a flare | A stretched bolt texture, rune ellipse, sparkles | Ground ellipse and six arcs | Plain ellipse dome, sparkles |
| Gaps against #52 | No knockdown | First bolt left while the staff was still swinging down | Not persistent; escape barely mattered | Expired; near-immune to projectiles; repaired from anywhere, even by MP that was not gained |
| Visual gaps | No buildup or aftermath; generic circles | Reads as orbs, not spears; no formation; weak impact | Does not show which way it pulls or when it ticks | HP hard to read; no hit or break effect |

## 2. References

**Toram (primary).** [Coryn Club, Magic tree](https://coryn.club/skill.php?tree=Magic), stored copy: Impact is a shockwave around the caster that halves the next MP cost and weakens when repeated, and a staff adds tumble chance. Lances fire one after another. Storm pulls enemies in. Enchanted Barrier absorbs 50-100% by damage type, restoring MP inside repairs it, casting is not flinched, and action speed rises inside.

Footage: only the videos from #42, studied earlier as still frames ([notes](../classes/mage/animation-references.md)). They show a white-violet burst for Impact and a standing dome for the barrier. **Lances and Storm have not been observed**; video of both would improve this proposal.

**Effect principles.** From the [League of Legends VFX tips](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips): one clear focal element, brightest value kept for the impact, bright leading edge, early peak and clean fade, few overlapping shapes.

**Genshin Impact, Wuthering Waves, Honkai: Star Rail (#54).** No footage or screenshots of these were studied, so nothing below is claimed to come from them. The broad ideas of one colour per element, a held beat before release and layered ribbon trails are general genre knowledge. **This part of #54 is still open.**

## 3. Visual proposals

![Concept mock-up](images/mage-vfx-concepts.png)

Shared identity: **crystal and wind**. Hard pointed shards for attacks, tapered curved blades for motion, violet as the Mage's base colour, and each skill with its own accent. Circles are limited to ground markers that show a real hit area.

| | Impact: Shatterburst | Lances: Glass spears | Storm: Inward gale | Barrier: Rune stakes |
|---|---|---|---|---|
| Palette | violet to white | indigo, blue, ice | teal, mint, pale lime | cyan with gold |
| Buildup | Shards drawn inward, frames 0-7 | A spear forms beside the Mage for each shot | Blades trace the ground at the target | Six stakes drop into place |
| Active | Shards burst out; ground splits both ways | Spearheads with two twisting ribbons | Each tick, blades tighten and streaks point inward | Lit stakes and a broken dome of three arcs |
| Impact | Brightest at frame 8 | Spear shatters into splinters, per hit | Short mint flash on the foe | The struck arc flares and throws chips; break cracks all arcs |
| Recovery | Slow falling chips, ground cracks fade | Ribbons thin out | Unravels over the last 30 frames | Stakes go dark one by one as HP drops |
| Readability | Ground spikes end at the real reach (130) | Three clear silhouettes, no fog | Centre stays open so the foe is visible; inner edge is the pull direction | Arcs are thin and never cover the face |
| Particle cap | 18 shards, 8 ground spikes | 3 spears, 6 splinters per hit | 7 blades, 16 motes | 6 stakes, 12 chips |

**Implementation plan after approval:** one `render/fx/mageFx.ts` in the style of `katanaFx.ts`, reusing `brush.ts`; each effect a pure function of the action frame, storm age or barrier HP, so it holds still during hit-stop. Rival Mages use the existing rival colours.

**Sync points:** Impact hit at frame 8. Lances shots at 30, 44, 58. Storm appears at frame 22, ticks every 30 after it. Barrier appears at frame 18.

## 4. Implementation decisions

All values are first test values, not balance-approved.

**Impact.** `interrupt: 'tumble'` on the skill. It uses the shared tumble immunity (10 s) and the same 75-frame hold as a posture break. Against a tumble-immune foe it deals damage only; it does not fall back to flinch. Guard, super armor and casting inside a barrier still prevent it. Damage, MP, posture and reach are unchanged.

**Lances.** Startup 24 to 30, with the staff levelled for the last 10 frames; spacing 9 to 14; active 24 to 32; recovery 28 to 22. Total 76 to 84 frames. Damage per lance (76) unchanged. Each lance resolves its own hit, and a small recoil marks each shot.

**Storm.** Cast, then the field runs on its own for 270 frames (4.5 s): radius 90, a tick every 30 frames (9 ticks) of 11 damage, 99 in total (old: 96). Each tick pulls up to 45 px inward; walking covers more than that between ticks. Ticks never flinch, stun or freeze the frame, and add no posture (old: 6 per hit). No pull while the foe blocks, has super armor or stands in their own barrier; a dodged tick does nothing. A new cast replaces the old storm. The game is 1v1, so multiple opponents were not handled.

**Barrier.** No time limit. Recasting moves it with its HP. After it breaks, the next cast makes a new one at full HP (600) for the normal 40 MP, with no cooldown. It takes **70% of ranged** (projectiles, storm ticks, echoes) and **40% of melee** damage, applied after block, guard, armor and ward, so the Mage is never immune. Flinch protection while casting inside is kept. Repair is 3 HP per MP **actually gained while inside**, from auto attacks, Maximizer and other on-hit or skill refunds. Passive regeneration is excluded, or the barrier would heal by itself. There is no MP Charge skill in this game.

## 5. Motion inside the barrier (research only)

Toram raises action speed inside the barrier. Options: (a) no bonus; (b) shorter recovery for spells cast inside, about 15%; (c) shorter startup. (c) makes the Mage harder to interrupt on top of the existing flinch protection. **Recommendation:** nothing until the win rate below is settled, then try (b).

## 6. Testing

- `npm run test:mage`: 27 rule checks. `npm run test:combo` and `npm run build` pass.
- Recorded in the real game (headless Chromium, scripted inputs), before and after.
- Bot matches (`scripts/balance.ts`, 200 per pair of kits):

| Mage win rate | Overall | vs Two-hand | vs Sword | vs Katana |
|---|---|---|---|---|
| Before | 48% | 16% | 37% | 61% |
| After | **57%** | 40% | 52% | 61% |

Switching changes off one at a time (100 per pair, with Storm still at 14 per tick: 60% overall) gave: without Storm's damage 49%, without Impact's knockdown 58%, with the old Lances timing 62%, without barrier absorption 23%. Storm was then lowered from 14 to 11. These are bots, not players.

## 7. Known limitations and open decisions

- **Mage is stronger in bot matches.** Levers: Storm damage or duration, barrier HP or shares, a cooldown after a break.
- **Impact into a follow-up.** The 75-frame knockdown likely guarantees part of Lances or Cannon at half MP. Not tested by hand.
- Bots place the barrier and move it only when over 300 px away; they do not deliberately walk out of storms or back into the barrier.
- Not playtested by a person. Other resolutions and two Mages at once were not checked.
- The current effects are placeholders until the proposal is approved.
