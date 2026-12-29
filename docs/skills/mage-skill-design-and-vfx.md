# Mage skills: audit, visual proposals and implementation (#52, parent #54)

**Status:** gameplay changes and a first implementation of the new effects are in the game, awaiting visual review. Research on the other games named in #54 is **not** complete (section 2). Keep PR #89 in Draft.

## 1. Audit (before this change)

| | Magic: Impact | Magic: Lances | Magic: Storm | Enchanted Barrier |
|---|---|---|---|---|
| Behaviour | Pulse on both sides, flinch, halves next MP | 3 bolts, 9 frames apart from frame 24 | 4 hits over 40 frames, Mage locked in the cast | 10 s limit; soaked 100% of projectiles, 50% of melee |
| Animation | Crouch, then rise with arms out | Staff overhead, then levelled | Staff spin, arm forward | Staff raised, then planted |
| Effects | Two expanding rings and a flare | A stretched bolt texture, rune ellipse, sparkles | Ground ellipse and six arcs | Plain ellipse dome, sparkles |
| Gaps against #52 | No knockdown | First bolt left while the staff was still swinging down | Not persistent; escape barely mattered | Expired; near-immune to projectiles; repaired from anywhere, even by MP that was not gained |
| Visual gaps | No buildup or aftermath; generic circles | Reads as orbs, not spears; no formation; weak impact | Does not show which way it pulls or when it ticks | HP hard to read; no hit or break effect |

## 2. References

### What was actually examined

| Source | What was seen | Used for |
|---|---|---|
| Direction board supplied in review (below) | The image itself | Main visual target |
| Toram videos from #42 | Still frames, studied earlier ([notes](../classes/mage/animation-references.md)): a white-violet burst for Impact, a standing dome for the barrier | Those two skills |
| [Coryn Club, Magic tree](https://coryn.club/skill.php?tree=Magic) | Text | Behaviour of all four |
| [League of Legends VFX tips](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) | Text | Value, hierarchy, timing |
| [VFX staples: shape, color, motion](https://80.lv/articles/vfx-staples-shape-color-and-motion/) | Text | Anticipation, climax, dissipation |

**Not examined:** no footage or screenshots of Toram's Lances or Storm, Genshin Impact, Wuthering Waves, Honkai: Star Rail or League of Legends gameplay. Image searches displayed results in the review chat, but only their titles reached the author, so nothing here is derived from them. Ideas such as layered ribbon trails or a held beat before release are interpretation from general genre knowledge. To close this part of #54, attach stills or clips of the effects you want matched.

### Direction board

![Direction board supplied in review](images/reference-direction-board.jpg)

| Skill | Observed on the board | Taken into the game | Left different |
|---|---|---|---|
| All | Near-white core, then a light tint, then a saturated translucent body over a dark scene; thin bright rims | Same order of values, with a dark under-layer for contrast on the arena | Vector shapes, not painted textures |
| Impact | Tall radiating spikes, translucent dome, flat ground rings, debris | All four, plus an inward compression first | Dome ends at the real reach (130) |
| Lances | Large faceted heads, long straight trails, thin rings, star-shaped impacts | All four, plus twisting ribbons | Smaller, and in side view |
| Storm | Wide stacked spiral ribbons, violet with blue, dark rubble | Funnel, ground arms, rubble, tick flash | Much smaller: it matches the 90 radius |
| Barrier | Faceted dome, floating plates, ground rune, bright hit and break | All, plus a durability gauge and cracks | No emblems on the glass |

## 3. Visual design

![Storyboard cut from gameplay](images/mage-vfx-storyboard.jpg)

One Mage family (blue to violet, pointed crystal forms, hexagram sigils), with a different shape and motion per skill. Each palette is deep, mid, light, accent, core; the core is reserved for release and impact.

| Skill | Player palette | Layers and particles | How it reads as its behaviour |
|---|---|---|---|
| Impact | `#2a0f66 #8a3dff #d08bff #ff6fe0` | 3 closing rings, 22 inward motes; dome, 26 spikes, 10 ground crystals, 18 chips, 12 embers | Inward then outward; the wave stops at the hit range |
| Lances | `#10247a #2f6bff #6fd6ff #9b7bff` | Sigil, 3 spears, 2 ribbons each; muzzle ring, 10 streaks; 16 splinters per hit | One spear leaves the rack per staff thrust |
| Storm | `#1c0f52 #6a3cf0 #56dcf0 #c07cff` | 5 ground arms, 7 double ribbons, 20 streaks, 7 rubble | Everything travels to the centre; a ring closes before each tick, then the eye flashes |
| Barrier | `#0a2a66 #3c92ff #a4e6ff #ffd66b` | Dome, 6 ribs, 6 plates, 10 gauge segments, up to 8 cracks; 34 facets on break | Plates and lit segments fall with HP; cracks spread; hits flash on the struck side |

The opposing Mage uses the same shapes in crimson, rose and amber (`PALETTES[1]` in `render/fx/mageFx.ts`).

**Sync.** Buildup follows the action frame, so an interrupted cast leaves nothing behind. Impact releases at frame 8. Lances leave at 30, 44 and 58, each with a staff thrust in `render/mage.ts`. Storm appears at frame 22 and ticks every 30 after it, from the same `age` that deals damage. Barrier appears at frame 18; its damage, repair and break effects are read from its HP.

## 4. Implementation decisions

All values are first test values, not balance-approved.

**Impact.** `interrupt: 'tumble'` on the skill. It uses the shared tumble immunity (10 s) and the same 75-frame hold as a posture break. Against a tumble-immune foe it deals damage only; it does not fall back to flinch. Guard, super armor and casting inside a barrier still prevent it. Damage, MP, posture and reach are unchanged.

**Lances.** Startup 24 to 30, with the staff levelled for the last 10 frames; spacing 9 to 14; active 24 to 32; recovery 28 to 22. Total 76 to 84 frames. Damage per lance (76) unchanged. Each lance resolves its own hit, and a small recoil marks each shot.

**Storm.** Cast, then the field runs on its own for 270 frames (4.5 s): radius 90, a tick every 30 frames (9 ticks) of 11 damage, 99 in total (old: 96). Each tick pulls up to 45 px inward; walking covers more than that between ticks. Ticks never flinch, stun or freeze the frame, and add no posture (old: 6 per hit). No pull while the foe blocks, has super armor or stands in their own barrier; a dodged tick does nothing. A new cast replaces the old storm. The game is 1v1, so multiple opponents were not handled.

**Barrier.** No time limit. Recasting moves it with its HP. After it breaks, the next cast makes a new one at full HP (600) for the normal 40 MP, with no cooldown. It takes **70% of ranged** (projectiles, storm ticks, echoes) and **40% of melee** damage, applied after block, guard, armor and ward, so the Mage is never immune. Flinch protection while casting inside is kept. Repair is 3 HP per MP **actually gained while inside**, from auto attacks, Maximizer and other on-hit or skill refunds. Passive regeneration is excluded, or the barrier would heal by itself. There is no MP Charge skill in this game.

## 5. Motion inside the barrier (research only)

Toram raises action speed inside the barrier. Options: (a) no bonus; (b) shorter recovery for spells cast inside, about 15%; (c) shorter startup. (c) makes the Mage harder to interrupt on top of the existing flinch protection. **Recommendation:** nothing until the win rate below is settled, then try (b).

## 6. Testing

- `npm run test:mage` (27 rule checks), `npm run test:combo` and `npm run build` pass. The effects change no game rules.
- Recorded in the running game at normal speed (headless Chromium, WebGL in software, scripted inputs), before and after, including two Mages at once.
- The barrier clip lowers its HP partway through, so that a break fits in the clip.
- Hit-stop: the effect draw commands stayed identical through all 35 frozen frames sampled.
- Cost of `MageFx.sync` on the test machine: median 0.3 ms or less, 95th percentile 1.2 ms or less. This excludes GPU time.
- Bot matches (`scripts/balance.ts`, 200 per pair of kits), unaffected by the visuals:

| Mage win rate | Overall | vs Two-hand | vs Sword | vs Katana |
|---|---|---|---|---|
| Before #52 | 48% | 16% | 37% | 61% |
| After | **57%** | 40% | 52% | 61% |

Switching changes off one at a time (100 per pair, with Storm still at 14 per tick: 60% overall) gave: without Storm's damage 49%, without Impact's knockdown 58%, with the old Lances timing 62%, without barrier absorption 23%. Storm was then lowered from 14 to 11. These are bots, not players.

## 7. Known limitations and open decisions

- **Mage is stronger in bot matches.** Levers: Storm damage or duration, barrier HP or shares, a cooldown after a break.
- **Impact into a follow-up.** The 75-frame knockdown likely guarantees part of Lances or Cannon at half MP. Not tested by hand.
- Bots place the barrier and move it only when over 300 px away; they do not deliberately walk out of storms or back into the barrier.
- Not playtested by a person.
- Visual weak points found in self-review: lance trails overlap into one line when all three are in flight; Storm is modest next to the direction board; the barrier veils the Mage slightly; the existing `BARRIER` callouts pile up under repeated hits.
- Effects have no sound and are not shown in menu previews. Other screen sizes and real GPUs were not checked.
