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
| Riposte | Crossed guard flung open | Invented |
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
