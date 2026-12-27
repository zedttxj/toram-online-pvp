# Body mechanics and timing principles

The first round of research, for issue #21, and how it was applied. Start from [README.md](README.md) for the current picture.

**How far to trust this:** it comes from written sources and from chapter lists that video
uploaders publish. Nobody watched the footage while writing it, so no observation here is
taken from a video. Treat the video section as a viewing list, and check the poses against it.

Several sources below are not about Toram. Issue #23 later ruled that out for judging how a
weapon should move: use them for body mechanics only, and see [reference-videos.md](reference-videos.md)
for Toram footage.

## References

### Videos to watch

| Video | Timestamps (from the uploader's chapter list) | Use it for |
|---|---|---|
| [Toram: 10 DPS vs. Maton Sword](https://www.youtube.com/watch?v=tCSsrlVGNpI) | 0:00 Katana, 1:48 Knuckle + Shield, 3:15 Halberd, 4:34 Two-Handed Sword, 5:52 Dual Sword | Side-by-side weapon rhythm and stance |
| [Toram: skill updates](https://www.youtube.com/watch?v=CAwLfLE6gAc) | 0:14 Shot, 3:01 Magic, 4:47 Martial, 5:42 Dual Sword, 6:35 Halberd | Bow, casting and halberd motions |
| [8 essential katana cuts](https://www.youtube.com/watch?v=g2LO3g1FABE) | none found | Cut directions for new katana swings |
| [9 basic katana strikes (short)](https://www.youtube.com/shorts/RTlIY_yhpzk) | none found | Quick overview of strike paths |

No motion-capture video or halberd choreography video with usable timestamps was found.
This is the main gap to fill.

### Written sources

| Source | What it says (paraphrased) |
|---|---|
| [The left foot is the foundation of kendo](https://kendojidai.com/2024/09/23/the-left-foot-is-the-foundation-of-kendo-kamei-toru/) | A sharp strike starts from the hips with the lead foot, and posture barely collapses. |
| [Katana swing guide](https://www.trueswords.com/the-proper-way-to-swing-a-katana-a-technical-guide.html) | Power comes from hip rotation; the body moves as one with sliding footwork. |
| [Katana training](https://darebee.com/fitness/katana-training-for-fitness.html) | The hips settle and the body drops into a cut, which ends in a decisive stop. |
| [Sword animation guide](https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide) | Heavy attacks need an obvious wind-up; follow-through sells commitment; cloth and hair trail. |
| [Animating with a two-handed weapon](https://80.lv/articles/breakdown-animating-tiny-character-with-massive-two-handed-weapon) | Get anticipation, impact and recovery poses readable before adding detail. |
| [Game animation feedback](https://itch.io/jam/sfasx-game-animation/rate/553420) | Lead with the hips and let the rest trail, both into the swing and back to idle. |
| [12 principles in games](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games) | Parts move at different rates; long follow-through can make controls feel unresponsive. |
| [Recurve shot sequence](https://us.humankinetics.com/blogs/excerpt/improve-your-shooting-recurve) | On release the draw hand travels back toward the shoulder while the bow arm stays out. |
| [Poleaxe training](https://botn.info/?p=12360) | Arm-only hits don't count; the whole body, especially the back, drives the blow. |
| [Meyer workshop outline](https://hroarr.com/?p=121) | Synchronise the body with the step; twist upper and lower body in opposition. |

## Body mechanics and timing

1. **Load, drive, carry, recover.** Weight goes to the rear foot, then the front. After
   contact the blade keeps going, and balance returns after that.
2. **The body moves in order:** legs and hips, torso, shoulders, elbows, blade, head.
3. **Feet stay put while hips move.** This is what separates a weight shift from a slide.
4. **Weight is mostly timing.** A longer coil, deeper knees, more carry and a slower
   recovery read as heavy. A still coil, short cut and firm stop read as sharp.
5. **Combat frame data comes first.** Poses fit inside each skill's startup, active and
   recovery. Animation never lengthens or shortens them.

## Weapon styles as implemented

These are design choices informed by the principles above, not copies of any footage.

| Class | Character | Key poses (`src/render/styles.ts`) |
|---|---|---|
| Katana | Still coil, very fast cut, upright back, held finish | Diagonal cut, rising cut |
| Sword | Balanced, off arm as counterweight | Forward cut, backhand |
| Two-hand | Long load, deep knees, most carry, slow recovery | Overhead, wide sweep |
| Halberd | Full shoulder turn, long arcs | Wide sweep, reap |
| Mage | Gather with weight back, release from the hips | Cast |
| Marksman | Planted feet, quiet torso, draw hand returns to the shoulder | Draw and release |

## How the system works

- `styles.ts`: key poses and per-class timing (`MOVE_STYLES`).
- `animation.ts`: `LAG` delays each body part during a strike; idle, run and stop.
- `gait.ts`: the run is built from foot positions, so planted feet don't slide.
- `skeleton.ts`: `sway` moves hips over planted feet; `twist` turns the shoulders.
- `rig.ts`: a damped spring makes hair, cape and skirt lag behind.

**Adding an attack:** write a `[windup, strike]` pair in `styles.ts` and return it from
`swings()`. Only list what differs from the class stance.

## Limitations

Revised after the later depth, skeleton and body-model work.

- **Side view.** Depth is faked by foreshortening (`yaw`, `yawB`, `bladeYaw`) and by narrowing
  the body during a spin (`turn`).
- **One torso angle.** The pose has a single `lean`, so chest and hips can't bend separately.
- **No ankle or toe joints** in the pose, so there is no heel-to-toe roll.
- **No facial expressions or grip changes.**
- **One gait.** Running and backing away share one foot path; there is no separate walk.
- **Short attacks** leave little room for a visible wind-up.

## Suggested next steps

Moved to [HANDOFF.md](HANDOFF.md).
