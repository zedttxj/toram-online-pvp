# Knuckles research (#96)

## Method and limits
One recording, `7deadb16-knuckle-solo.mp4` (854x408, 30 fps, 129 s): a solo boss fight.
I sampled it as still frames, at 1 to 30 frames a second depending on the passage, and found
skill activations from the blue name callouts.

**What it can and cannot show.** The character is about 50 px tall in combat, the camera
is behind and above, and boss effects cover the body in most skill frames. Order, timing and
effect shapes are readable. **Joint angles mostly are not.** The body mechanics below are
therefore labelled:

- **[O] Observed** in the footage.
- **[D] Documented** by a written source.
- **[I] Interpretation**: our design choice from general martial-arts mechanics.

![Reference frames](images/reference-frames.jpg)

## Gameplay timestamps [O]
| Time | What is on screen |
|---|---|
| 0:12.8–0:13.2 | Close-up guard stance: feet wide, knees soft, both fists out between waist and chest, elbows away from the body (A) |
| 0:14.1–0:16.2, 0:50.0–0:50.7 | Ordinary run: forward lean, long stride, bent arms pumping (B) |
| 0:29.3–0:30.5 | Geyser Kick → Slide → Rush |
| 0:43.6–0:45.2 | Geyser Kick → Slide → Rush → Shell Break |
| 0:49.2–0:50.0 | Asura Aura: thin sphere ring, horizontal light streak (H) |
| 1:30.5–1:32.0 | Goliath Punch: low wide crouch with an arm extended (C), then a large ground burst and light column |
| 1:39.4–1:41.9 | Geyser Kick → Slide → Rush → Geyser Kick → Goliath Punch; an airborne turning pose at 1:41.47 (D) |
| 1:45.4–1:46.2 | Attacks with no callout: twisting torso with the arm flung back (E), a knee chambered high (F) |
| 1:50.6–1:51.8 | Geyser Kick → Slide → Rush (G) |
| 1:53.8–1:55.0 | Goliath Punch → Slide → Rush, ringed shockwaves |
| 0:55, 1:38 | Combo menu: Shell Break, Kairiki Ranshin and Slide each open a combo |

## Slide

### What is known
- [D] "Slides at high speed to close distance on an enemy. The accuracy of your next skill
  increases." Main Knuckle only; combo start or middle; no damage listed
  ([Coryn Club, Martial tree](https://jp.coryn.club/skill.php?tree=Martial), stored copy).
- [O] Its callout lasts about **0.1 s** before Rush replaces it, in all the activations checked.
  It is a link, not a showpiece.
- [O] In these clips the fighter is already close, so little ground is covered. Curved white
  arcs lie on the floor around the feet.
- [O] **The body pose is not readable.** The footage gives no evidence for foot placement,
  lean or arm position.

### Breakdown used here [I]
Toram's near-instant Slide would look like a teleport in a side view, so ours is slower
(about a quarter second) and shows each stage.

| Stage | Hips and torso | Feet | Arms |
|---|---|---|---|
| 1. Load | Sink, weight back over the rear leg, slight forward fold | Both planted, knees deep | Rear fist drawn to the ribs |
| 2. Push | Hips launch forward first; torso follows to a strong lean | Rear leg drives to full extension, lead foot reaches low | Lead fist stays up as a guard |
| 3. Glide | Hips lowest, torso level over the front thigh, shoulders turned | Long low lunge, lead shin near vertical, rear leg trailing | Lead forearm forward, rear fist cocked |
| 4. Brake | Torso rises, hips settle back over the base | Lead leg straightens to plant against the momentum | Rear fist stays loaded |
| 5. Link | Already wound up for a rear-hand punch | Lead foot planted | No return to idle first |

Travel accelerates from rest, peaks in the first half and brakes to a stop **in front of** the
target (it does not pass through).

## Punch and kick mechanics
Sources: kicks start at the hip and travel out to the foot, and leg drive matters because it
raises ground reaction force
([Corcoran et al., 2024, review of kicking](https://pmc.ncbi.nlm.nih.gov/articles/PMC10974023));
strong roundhouse kicks show fast pelvic rotation
([PLoS One 2017](https://pubmed.ncbi.nlm.nih.gov/28841670/)). The punch rows apply the same
ground-up order by analogy; no punch study was read.

| Strike | Feet | Hips and torso | Shoulders and arms | Recovery [I] |
|---|---|---|---|---|
| Jab (quick) | Small lead-leg step | Little turn | Lead arm straight out and straight back | Returns at once to guard |
| Cross (committed) | Rear leg extends, weight to lead foot | Hips then torso rotate through | Rear arm extends; lead fist pulls to the chin | Hips return first |
| Hook | Pivot | Torso rotation carries it | Elbow stays bent | Weight left on the far side, ready to return |
| Uppercut | Sink, then stand | Hips rise under the fist | Elbow bent, fist travels up | Tall for a moment |
| Low / mid kick | Support knee soft | Torso counters backward | Arms swing opposite the leg | Re-chamber, then set down |
| High kick | One leg carries all weight | Big backward lean, hips open | Arms spread for balance | Slow: the leg must come back |

The high kick is thrown with the near leg: from a side view a far-leg kick hides behind both bodies.

## Consecutive attacks [I]
Each strike starts from where the last one finished: a jab leaves the hips ready to turn into a
cross; the cross loads the lead leg for a kick off the rear; a landed rear kick becomes the new
front foot. Never return to idle between beats.

## Anticipation, execution, impact, recovery
| | Quick (jab, Rush beats) | Heavy (Goliath Punch, Geyser Kick) |
|---|---|---|
| Anticipation | 2–4 frames, mostly hips | Long visible coil, weight fully on one leg, held |
| Execution | Arm path short | Feet, hips, torso, shoulder, fist in order |
| Impact | Snap and leave | Deepest extension, held a few frames |
| Recovery | Flows into the next beat | Follow-through, then balance restored from the hips |

## Skills and effects
What is documented and observed. Our effect designs are in [vfx.md](vfx.md).

| Skill | [D] Coryn Club | [O] Effects seen |
|---|---|---|
| Slide | Close distance, accuracy up | Floor arcs |
| Rush | Quick hits, AGI scaling, speed buff | Rapid white rings and streaks |
| Triple Kick | Three quick hits, more critical | Not identified |
| Shell Break | Armor-piercing straight punch | Callout only, covered |
| Sonic Wave | Impulse wave, Tumble, +4 m | Not isolated |
| Goliath Punch | Crusher; not loaded | Orange ground burst, ring, light column |
| Geyser Kick | Crusher; not loaded | Pale blue eruption |
| Energy Control | Nullifies damage | Not identified |

## RigMuse 3D references
Searched the RigMuse motion library. **Only each clip's description and numbers were read.**
Downloading the 3D files needs a paid plan, and the pose board we queued
([RigMuse design](https://rigmuse.com/#design=d1798602779028cceb5)) has not rendered, because
it builds only while rigmuse.com is open. No pose below comes from watching a clip.

| Clip | Length | Travel | Description says | Used for |
|---|---|---|---|---|
| Twin Daggers Slide Forward | 0.70 s | 337 cm | Slide with a forward punch, legs extended | Supports a long low lunge with the fist ready |
| Roundhouse Kick | 0.72 s | 67 cm | High kick, other leg planted, arms raised for balance | Head-high kick, one support leg, arms countering |
| Heavy Uppercut | 1.02 s | 80 cm | Full-body momentum, one arm high, other out for balance | Uppercut rises from the hips |
| Punch Lunge Combo | 0.75 s | 46 cm | Punches with forward momentum, balanced stance | Rush beats keep a base and creep forward |
| Flying Kick | 2.10 s | 282 cm | One leg extended upward, arms out mid-air | Airborne second hit of Floating Kick |
| Counterattack Punch | 3.02 s | 161 cm | One arm punching, the other bent | Counter keeps a hand back at guard |

The lengths are for comparison only: game skills are timed by their rules, and a capture clip
includes settling time. Travel is in the clip's own units.

## Gaps
- Coryn Club's Crusher page would not load, so Crusher rules are unverified.
- Floating Kick, a counterattack and Energy Control were **not identified** in the footage.
  Their motion is entirely [I].
- One recording of one player. Camera-side footage of Slide would settle the pose.
