# Dual Sword

Toram Online is the reference. These notes come from frames sampled about every 0.5 s from
four gameplay recordings (1280x720) supplied by the project owner. The frames aren't stored
in the repo. Timestamps below refer to those clips.

At this sampling rate, poses can be seen but the motion between them can't.

## Observed

| Clip and time | Motion | What the frames show |
|---|---|---|
| 1: 13.5 s | Sheathing | Hands over the shoulders, blades still in hand |
| 1: 14.0-15.5 s, 2: 3.5-5.0 s | Idle after combat | Both swords crossed in an X on the back |
| 2: 1.5 s, 4: 6.0-8.5 s | Running | Blades drawn, held low and out, body leaning forward |
| 1: 1.5 s, 1: 9.0 s, 4: 12.0 s | Between attacks | Arms spread, one blade each side, wide bent stance |
| 1: 3.0-3.5 s, 4: 1.5-2.0 s | Spinning Slash | Body turns, circular trails right around it |
| 1: 11.5 s, 4: 14.0 s | Aerial Cut | Airborne and inverted |
| 1: 12.0 s, 4: 15.0 s | After Aerial Cut | Back on the ground |
| 2: 0.0-0.5 s | Storm Reaper | Moves in toward the target |
| 2: 2.0-2.5 s | Lunar Misfortune | Wide stance inside a burst of light |

## Not observable

- Whether single strikes alternate hands, or land together.
- Twin Buster Blade (clip 3): camera and effects hide the character.
- Any dodge or block.
- The order of poses inside any one swing.

## How it maps to our game

The skill names differ, so these pairings are design choices.

| Ours | Animation | Basis |
|---|---|---|
| Ready stance | Blades spread, knees bent | Observed |
| Idle for 2.5 s | Swords crossed on the back | Observed pose; the delay is ours |
| Run | Blades trailing low and back | Observed |
| Arcane Cross, hit 1 | Spin | Spinning Slash |
| Arcane Cross, hit 2 | Somersault into a two-blade chop | Aerial Cut |
| Twin Blades | Near hand, far hand, both, spin | Invented |
| Trigger Slash | Single near-hand cut | Invented |
| Auto attack | One hand, the other, both, then a turn; 24 frames; lead hand swaps each swing | Invented |
| Block, dodge | Crossed blades; low dash, blades trailing | Invented |

## Implementation

- `src/render/dualSword.ts` holds all Dual Sword motion.
- `buildRig(..., dual)` adds the off-hand sword, angled by `Pose.bladeB`.
- `Pose.turn`, `flip` and `lift` move the drawn body only; `stow` sheathes the swords.
- Hit timing and cooldown are unchanged. Auto attacks still resolve both hits on the same
  tick, so the four animated strikes are visual only. A landed attack recovers double MP from
  whatever grants it (Focus Stance). Hurtboxes stay on the ground during the somersault.

## Footage that would help

Close camera, effects turned down, no cuts, side on if possible: auto attacks, each skill
used alone, a dodge, and drawing and sheathing. Send the video files, not screenshots,
so every frame can be read.

## Second set of recordings (issue #23)

Three clips from the project owner: A = `2026-12-25_21-03-20.mp4`, B = `..21-04-55.mp4`,
C = `..21-05-28.mp4`. Names and times come from the on-screen skill labels, sampled every
0.5 s (B also at 0.1 s). Effects hide much of the motion.

| Skill label | Clip and time | What can be seen |
|---|---|---|
| Shadowstep | A 3.0-3.5 | Camera swings as the user relocates |
| Spinning Slash | A 5.0-7.0, B 0.9-2.1 | Both blades level and outstretched, whole body turning, ring at waist height |
| Blazing Shining Cross | A 8.5-10.5 | Large flash and crossing light; pose hidden |
| Saber Aura | A 12.0-12.5, A 42.0, C 17.0-17.5 | Label and glow; pose hidden |
| Shining Cross | A 17.5 | Light burst; pose hidden |
| Lunar Misfortune | A 24.5-25.0, A 29.0-30.0 | Burst around the user; pose hidden |
| Phantom Slash | A 33.5-34.0 | Label only; pose hidden |
| Aerial Cut | B 2.8-3.7 | Leaps with a knee tucked, lands low with blades spread down |
| Phantom Eclipse, Assault Chase, Orbit Reaper | C | Seen, not implemented: no mechanics source found |

## Skill mechanics and where they come from

- [C] Coryn Club Dual Sword tree, https://coryn.club/skill.php?tree=DualSword (read only as
  search excerpts; the pages could not be loaded).
- [O] Official Lv5 notice, https://en.toram.jp/information/detail/?information_id=7321
- [I] Community list, https://iruna-online.info/toram/skills/dual_sword_skills

| Ours | From Toram | Our simplification |
|---|---|---|
| Spinning Slash, Aerial Cut | [C] pressing forward during the spin unleashes Aerial Cut for more MP; [O] Aerial Cut also works alone | Follow-up only, to fit ten keys |
| Lunar Misfortune | [O] press back to retreat and pierce with a moonlight blade; guaranteed hit from 8 m | "From afar" ignores guard |
| Phantom Slash | [I] invincible while acting, cancelled by moving, may Freeze | Cuts from where the user stands, 250 px; no Freeze (no random status here) |
| Storm Reaper | Excerpt (community wiki): attack, jump back invincible, next close attack stronger | +50% on the next melee skill |
| Shining Cross | Excerpt (NamuWiki): HP recovery buff on use | Small heal over 9 s |
| Saber Aura | [I] stats and speed up, spends HP while active | +15% damage, +20% speed, drains HP |

All MP, damage, range and frame numbers are our own. Crescent Saber and Twin Buster Blade
are left out. Animations other than Spinning Slash and Aerial Cut are our interpretation.

## Adjustments after playtesting

| Skill | Change | Basis |
|---|---|---|
| Riposte | Removed; Sword's U skill is now Trigger Slash (no parry) | Not a Toram skill, and too strong |
| Shining Cross | Two travelling blades that fade after 250 px | Project owner: short long-range attack |
| Lunar Misfortune | Appears 40 px in front of a foe within 400 px, then press back to retreat | Project owner, and the official description of the retreat |
| Phantom Slash | No teleport; longer reach and longer invincibility | Project owner; official range is longer than melee |
