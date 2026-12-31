# Animation architecture research (issue #95)

Research only. No game code is changed. Read together with `docs/animation-research/architecture.md`, which covers the file map and priority order.

**Short answer:** no skeleton redesign is needed now. The biggest gaps are that feet are not planted, hips cannot turn, and the torso has no control of its own. All three can be addressed with a few new pose values, one at a time.

## 1. Architecture
`Match` → `FighterView` (builds `AnimState`) → `Animator` (picks a target pose, eases toward it) → `solve()` (joints) → `Rig.apply` (art) → body transforms and effects in `FighterView`.

**Representation.** A `Pose` is a flat list of numbers. `solve()` is pure: facing right, origin between the feet. Bones: torso 31, thigh 22, shin 22, upper arm 14, forearm 13 px; neck height about 77 px.

**How parts move.**
- *Hips:* height comes from whichever leg reaches lowest; `dx` moves the whole body; `sway` shifts the hips over feet that stay put.
- *Torso:* one segment from hip to neck, tilted by `lean`.
- *Shoulders:* fixed points on the torso, ±5 px; `twist` slides them up to 4 px each.
- *Legs:* angles (`thigh`, `knee`), with two-bone IK used for `sway` and the run cycle.
- *Arms:* angles, or IK to reach a two-handed grip or the scabbard.
- *Head:* `lean × 0.4 + head`.
- *Depth:* `yaw`, `yawB`, `bladeYaw` shorten arms and blade (never below 30%). `turn` squashes the whole body horizontally (never narrower than 40%). `flip`, `lift` move the whole drawing.

**Art.** The default (WebGL) model bends meshes along the bones. The torso is already a curve through a mid point whose angle is `lean × 0.4` (`torsoSpine`), and it narrows 18% at full twist. Canvas and `?model=classic` use rigid sprites. Hair and cape follow one damped spring.

**Timing.** The clock is each skill's startup, active and recovery. `LAG` in `animation.ts` delays body parts (legs, hips, torso, shoulder, elbow, blade). `snap` sets how fast the drawn pose chases its target.

**Responsibilities.**
| Shared | Weapon-specific |
|---|---|
| Idle, run (`gait.ts`), air, landing, braking, block, dodge, reactions, smoothing | `katana.ts`, `dualSword.ts`, `twohand.ts`, `mage.ts`, `knife.ts` choreography |
| Default swings and class timing (`styles.ts`) | Class reaction overrides (only Two-Hand today) |

**Transitions.** The first matching state wins and smoothing hides the seam; there is no explicit blend between states. A tumble is a pose plus a rigid rotation of the whole character up to 85° (`root.angle`).

## 2. What it does well
Deterministic and testable without a browser; body size applies to every animation automatically; two-bone IK already exists; staged body-part timing already exists; the refined model can bend a torso.

## 3. Confirmed limitations
Figures and numbers come from `scripts/animation-limits.ts`, which runs the real animator and solver.

### L1. Feet are not planted
![dx moves the feet](images/dx-slides-feet.png)

`dx` moves the hips and both feet together, so every lunge written with `dx` slides the stance. The back foot also floats at rest, because only the lowest foot is placed on the ground:

![idle back foot](images/idle-back-foot.png)

| Class | Back ankle above ground at idle |
|---|---|
| Two-Hand | 5.9 px |
| Katana | 4.7 px |
| Sword, Halberd, Bowgun | 3.4 px |
| Mage | 1.0 px |

Horizontal travel of the weight-bearing ankle during a skill, standing on the spot in the test:

| Kit | Median skill | Largest |
|---|---|---|
| Katana + daggers | 40 px | 139 (Triple Thrust) |
| Sword + dual | 30 px | 38 (Twin Blades) |
| Two-Hand | 19 px | 91 (Storm Blaze) |
| Halberd | 72 px | 74 (Lance) |
| Mage + daggers | 26 px | 107 (Flincher Knife) |
| Bowgun | 16 px | 17 (Parabola Cannon) |

These totals include intended lunges and steps. The pose cannot say which foot is meant to stay down, so the two cannot be told apart, which is itself the limitation. **Cause:** mostly the solver. **Affects:** all classes.

### L2. Hips cannot turn
![twist range](images/twist-range.png)

From `twist` -1 to +1, shoulders move 8 px and the hips and neck 0 px. Hip joints are fixed at +3 and -4 px. A "hips first" sequence can only shift the pelvis (`sway`), not rotate it. **Cause:** skeleton. **Affects:** Katana, Two-Hand, Halberd, Dual Sword most.

### L3. The torso has no independent shape
One `lean` drives chest, pelvis curve and part of the head. A chest cannot lean back over a forward pelvis (the wind-up of a heavy swing or a cast). **Cause:** the pose, not the art, which can already curve.

### L4. Shoulders barely read
They are 10 px apart, under a torso drawn about 17 px wide at the chest (`TORSO` profile), so twist is hard to see. Only armoured classes get a shoulder piece. **Cause:** proportions and art.

### L5. Rotation is a flat squash
`turn` scales the finished drawing horizontally, so front and back look alike and every part turns at once. **Cause:** architecture. **Affects:** Dual Sword spins.

### L6. Falling is rigid
Tumble and knockout rotate the whole character as one piece, so no body part hits first or settles later. **Cause:** `FighterView`. Relevant to #93; **affects** all classes.

### Not a main cause
Smoothing: the drawn hand trails its target by a median 3 to 10 px at its worst moment (Mage most).

## 4. Evidence from development
| Case | What happened | Lesson |
|---|---|---|
| Mage and Katana body polish | The developer saw little difference. Against `main`, typical joint movement was under 0.3 px for Katana (peak 25 on Zantei) and 1 to 8 px for Mage, on a figure about 77 px to the neck | Small changes to timing and knees do not read. Change silhouette: stance width, torso angle, hip position |
| Arcane Strike slide | Needed a hand-built seated pose, checked frame by frame | Leg angles can do it, but there is no foot or seat contact target |
| Divine Slash leap | Built with `lift`, `dx` and `lean` | Airborne poses work |
| Two-Hand blade | `groundBlade` solves the skeleton again to keep the tip above the floor | Weapon and ground contact need their own handling |
| Iai draw | Needed two new pose values (`saya`, `bare`) and IK | Adding a pose value is a workable way to extend |

The stick-figure renders used for those reviews understate the in-game art. No in-game captures were available for this study.

## 5. By class
| Class | Needs | Mostly blocked by |
|---|---|---|
| Katana | Planted pivot, hip turn, still finish | L1, L2 |
| Dual Sword | Counter-rotation, spins that show a back | L2, L4, L5 |
| Two-Hand | Deep load, chest against hips | L1, L3 |
| Halberd | Long arcs from the hips, footwork | L1, L2 |
| Mage | Chest and head shape while casting | L3, L4 |
| Bowgun | Steady stance, recoil through torso | L3 (least affected) |

## 6. Options
| Option | Fixes | Effort | Runtime cost | Upkeep and risk |
|---|---|---|---|---|
| A. Foot planting: per-leg ground targets solved with existing IK | L1 | Medium | Two small IK solves | Must default off so current poses do not change |
| B. `pelvis` value: hip joints move and narrow with it | L2 | Small to medium | Negligible | Skirt and belt follow the hips |
| C. `chest` value feeding `torsoSpine` | L3 | Small for meshes | Negligible | Head, shoulders, cape attach to the chest; sprite model needs a fallback |
| D. Wider shoulders, shoulder cap, chest and hip profiles | L4, appearance | Small to medium, art | A few meshes | Check every outfit and body size |
| E. Segmented falling (pose keys during the tilt) | L6 | Small | None | Belongs to #93 |
| F. Front and back art for turns | L5 | Large | More textures | Every outfit and hairstyle |
| G. New shoulder or spine joints, or 3D | L3, L5 | Very large | Higher | Rewrites every animation. **Not recommended** |

Costs are estimates; no frame-time measurement was made.

**Appearance against motion.** D improves how characters look. A, B and C improve how they move. Neither needs a new skeleton.

**Secondary motion.** The single spring drives hair, cape and skirt together. A second spring for the head is an optional, cheap extra.

## 7. Recommended order
| Phase | Work | Necessary? | Depends on |
|---|---|---|---|
| 0 | A review sheet at in-game size showing before and after, plus `animation-limits` numbers, so changes too small to see are caught early | Yes | - |
| 1 | A. Foot planting, starting with the idle back foot | Yes | 0 |
| 2 | B and C, both defaulting to 0 so existing poses are identical | Yes | 0 |
| 3 | D. Silhouette | Yes, for the appearance goal | - (can run beside 1 and 2) |
| 4 | Adopt the new values class by class: Two-Hand and Katana first | Yes | 1, 2 |
| 5 | E with #93; head spring | Optional | - |
| 6 | F, only if spins still look flat | Optional | 4 |

Suggested first issue: foot planting, proven on Katana idle and one lunge, with a check that untouched poses solve to the same joints.

## 8. References
- [Godot cutout animation](https://docs.godotengine.org/en/latest/tutorials/animation/cutout_animation.html): hip as root, torso as its child, IK for feet.
- [Character rigging tutorial, University of Washington](https://courses.cs.washington.edu/courses/cse459/03wi/Projects/Adam/rigging/adamRig.html): separate torso and waist under the root; planted foot.
- [afterpose](https://docs.rs/afterpose): foot planting and spring bones as separate steps after the animation pose.
- Project notes in `docs/animation-research/`.
