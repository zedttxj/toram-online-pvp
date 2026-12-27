# Weapon comparisons

State of `main` after PR #56. **Observed** means seen in frames of a Toram recording; **own design** means
we made it up. Numbers come from [measurements.md](measurements.md).

## At a glance
| Weapon | Own choreography | Toram footage studied | Timing identity (`MOVE_STYLES`) | Pose sheet |
|---|---|---|---|---|
| Katana | Yes, `katana.ts` | Yes, limited | Long stillness, very fast cut, held finish | [sheet](poses/katana.svg) |
| Dual Sword (sub-weapon) | Yes, `dualSword.ts` | Yes | Uses Sword timing | [sheet](poses/sword.svg) |
| Two-Hand Sword | Yes, `twohand.ts` | Yes | Slow load, deep knees, most carry | [sheet](poses/twohand.svg) |
| Mage (staff) | Yes, `mage.ts` | Yes | Calm gather, small motions, rises off the ground | [sheet](poses/mage.svg) |
| Daggers (sub-weapon) | Yes, `knife.ts` | No | Uses the class timing | class sheets |
| One-handed Sword | No | No | Balanced, off arm as counterweight | [sheet](poses/sword.svg) |
| Halberd | No | No | Full shoulder turn, long arcs | [sheet](poses/halberd.svg) |
| Marksman (bow) | No | No | Planted feet, quiet torso | [sheet](poses/marksman.svg) |
| Knuckles (sub-weapon) | No (jab and hook keys) | No | Uses the class timing | [sheet](poses/sword.svg) |
| Bowgun, Magic Device | Not in the game | No | | |

## Katana
- **Stance:** middle guard; sheathes after 2 s without fighting and stays sheathed while walking.
- **Attacks:** auto attack alternates a diagonal and a rising cut. Eight skill motions.
- **Observed:** upright neutral with the blade at the hip, low forward crouch, held low finish.
- **Own design:** cut directions and footwork inside every swing; effects hide them in the footage.
- **Gaps:** dodge and block are the shared ones. Dual Katana does not exist here. See [unmerged/](unmerged/README.md).

## Dual Sword
- **Stance:** blades spread; crossed on the back after 2.5 s. Own run, block and dodge.
- **Observed:** crossed sheath, trailing blades on the run, wide guard, whole-body spin, somersault cut.
- **Own design:** whether strikes alternate, the order of poses inside a swing, block and dodge.
- Details: [dual-sword.md](dual-sword.md).

## Two-Hand Sword
- **Stance:** low guard, blade angled down; both hands on the grip; own carry, block, dodge, jump and reactions.
- **Observed:** Lunar Slash, Hammer Slam, Sonic Blade, the ready stance and the running lean.
- **Own design:** Earth Cleaver, Storm Blaze, Gladiate, Meteor Breaker.
- The blade is kept from passing through the floor (`groundBlade`).
- Details: [animation references](../weapons/twohand/animation-references.md).

## Mage
- **Attacks:** casts, not swings; the staff leaves the hand and floats.
- **Observed:** floating staff, hovering caster, Impact, Magic Cannon, Barrier, Maximizer, Arrows.
- **Own design:** Lances and Storm, hand positions, charge posture.
- Details: [animation references](../classes/mage/animation-references.md).

## One-handed Sword
- Shared cut and backhand keys. The stance differs from the base stance only in blade angle.
- **Gap:** no footage studied; the most generic weapon in the game.

## Halberd
- Shared wide sweep, reap and thrust keys. The stance changes only blade and shoulder.
- **Gap:** no footage studied, no own file, no own run, block or dodge. Best next target.

## Marksman
- Draw and release with planted feet: the hips don't travel forward or back during skills, which is intended.
- **Gap:** no footage studied. Issue #23 gives Bow timestamps that nobody has watched.

## Differences the script can measure
The auto attacks of Sword and Marksman keep the hand within 6 px of each other on average, the closest pair;
Katana and Halberd are the furthest apart, at 39 px. This compares hand paths only, not the weapon drawn.
