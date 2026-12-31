# Bowgun QA (#84)

Tested on `main` at `e1da40f`. No game code was changed. `npm run build` and `npm run test:bowgun` pass.

Expected behavior comes from `docs/skills/bowgun-skill-design-and-vfx.md` (our PvP design) and the skill text. Toram behavior was not re-verified; that note separates Toram findings from PvP proposals.

## Summary
| ID | Finding | Class | Severity |
|---|---|---|---|
| BG-01 | Charge keeps building during the release wind-up | Confirmed bug | P2 |
| BG-02 | A combo with Twin Storm switches it off on the second use and wipes Overheat | Confirmed bug | P2 |
| BG-03 | Casting another charge skill silently discards the stored charge | Confirmed (contradicts the note) | P2 |
| BG-04 | Vanquisher consumes both Overheat and Kairiki Ranshin | Text mismatch | P3 |
| BG-05 | Twin Storm cannot be switched off with under 20 MP | Needs decision | P3 |
| BG-06 | Cross Fire release covers the target in glow | Visual | P3 |

## Findings
Frames are at 60 a second. Every case is in [bowgun-probe.ts](evidence/bowgun-probe.ts), output in [bowgun-probe.log](evidence/bowgun-probe.log). Sub-weapon: all three unless noted (reproduced with Arrows).

### BG-01: Free charge during release wind-up (P2)
- **Steps:** cast Cross Fire, wait until about 50 frames of charge (level 1), press again.
- **Expected:** level 1 fires.
- **Actual:** level 2 fires. All cases tried gained one level: 10→1, 50→2, 110→3 (Cross Fire); Piercing Shot at 28 frames released level 1.
- **Impact:** every level arrives early, by 20 frames for Cross Fire and 12 for Piercing Shot.
- **Source:** `Match.buildCharge` runs until `bowgunCast` reads the level on the release's startup frame.
- **Suggestion:** fix the level at the moment of the second press.

### BG-02: Combo toggles Twin Storm off (P2)
- **Steps:** combo Twin Storm > Vanquisher. Use it, build 10 Overheat with normal attacks, use it again.
- **Expected:** Twin Storm stays on and Vanquisher spends 5 Overheat.
- **Actual:** Twin Storm turns off, Overheat goes 10→0, Vanquisher deals 180 (no bonus).
- **Suggestion:** as a combo step, skip Twin Storm when already on. The stance is on/off by design, so the lead should choose.

### BG-03: Stored charge silently lost (P2)
- **Steps:** charge Cross Fire to level 2, then cast Piercing Shot. Or charge Piercing Shot, then use Quick Loader.
- **Expected:** the note says a charge is kept through movement and other skills.
- **Actual:** the first charge is replaced, with no message and no MP back.
- **Source:** `bowgunCast` overwrites `f.charging`.
- **Suggestion:** hold one charge per skill, or refuse the second with a tag.

### BG-04: Vanquisher spends both boosts (P3)
- **Steps:** have 5 Overheat and Kairiki Ranshin active, cast Vanquisher.
- **Expected:** the skill text reads "Spends 5 Overheat, **or** Kairiki Ranshin".
- **Actual:** both are spent. Damage: none 180, heat 270, buff 286, both 376.

### BG-05: Cannot switch Twin Storm off when low on MP (P3)
With 10 MP the second cast is refused. If toggling off should be free, this is a bug.

### BG-06: Cross Fire release readability (P3)
The charged release hides most of the opponent. See [frames](evidence/bowgun-arrows-charged.png).

## Questions for the lead (not counted as defects)
- Piercing Shot's release is invincible on frames 10-21. Neither the note nor the skill text says so. Intended?
- Bowgun Cross Fire keeps charging through hit-stun (it has no `stops` flag, unlike the Bow's). The per-level text tags in `buildCharge` therefore never show for it.
- #84 asks to check Parabola Cannon's descent. It fires straight, which matches the note's research.
- Wolf Sniper (P4): used up close it pulls back about 30 px; beyond 420 px there is no dash and the MP is still spent.

## Test matrix
| Area | Dagger | Arrow | Shield | Result |
|---|---|---|---|---|
| Multiple Hunt variant | dash + 2 hits | 1 piercing, armor break | 3 bolts, armor | Pass, distinct |
| Shield Cannon | - | - | yes | Pass, reach ends between 300 and 440 px |
| Cross Fire, Piercing Shot | yes | yes | yes | BG-01, BG-03, BG-06 |
| Vanquisher: no dash or invincibility | yes | yes | yes | Pass; BG-04 |
| Parabola Cannon: shot then trap | yes | yes | yes | Pass up to 440 px |
| Twin Storm, Overheat | yes | yes | yes | Heat builds only on landed attacks; long stun ends it; BG-02, BG-05 |
| Quick Loader, Kairiki Ranshin | yes | yes | yes | Pass (logic only) |
| Manual activation | yes | yes | yes | Pass |
| Combo activation | - | yes | - | BG-02. Cross Fire release by second press works |
| MP refusal; release costs 0 | - | yes | - | Pass |
| Cooldowns | | | | None exist; the note lists none |
| Walk, jump, dodge during wind-up | yes | yes | yes | Refused, pass |
| Interruption | - | yes | yes | Pass; Shield Multiple Hunt takes 60 of 100 and keeps casting |
| Shield guard | - | - | yes | Halves damage, pass |
| Target crosses behind | - | yes | - | Shot keeps its cast direction (counterplay) |
| Frames in the real game | hunt | hunt, charges, Vanquisher, Parabola | hunt, cannon | No script errors. One blocked external resource (name not resolved) |

## Not tested
Live opponent play, AI use, sound, touch controls, feel and timing on a real device. Twin Storm, Quick Loader and Kairiki visuals and the Parabola trap burst were not captured. Animation sync was judged from sampled frames only. Nothing has been fixed yet, so nothing is retested.
