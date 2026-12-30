# Phantom Slash: iframes, slide escape, recovery (#100)

Timing values are proposals to tune in play. Times are at 60 frames a second, not counting hitstop.

| Frames | Before | After |
|---|---|---|
| Total | 68 | 74 (no slide), 64 to 84 with a slide |
| Invulnerable | 0-67 (all of it) | 4-39, and ends as soon as a slide starts |
| Hits | 16, 26, 36 | unchanged |
| Leaving early | fresh press after the last hit, instant | press a direction: 26-frame slide (frames 38-58) |
| Reuse | no limit | 240 frames (4 s) from the cast |

## Why
- **4-frame tell:** a well-read attack can catch the start.
- **Ends at 40:** covers all three cuts. The 34 frames after it can be punished (the universal dodge gives 14 protected frames).
- **Slide:** 18 frames of travel (about 100 px) and 8 planted, unprotected. It trades the end of the recovery for position: early slides save up to 10 frames, late ones cost up to 10.
- **4 s:** the skill is up about 1.2 s of every 4, protected for 0.6 s at most.

## Rules
- Only a direction pressed during the skill counts. A key held from a walk does nothing.
- Nothing can be done during the skill or the slide: no skill, jump, dodge or steering.
- A queued combo skill starts after the slide ends.
- A recast while recharging is refused at no MP cost; the HUD shows the time left. As a later combo step, it ends the chain.
- The AI skips it while recharging.

## Inputs
The game is side-view: only left and right slide. Up is jump and does not cancel; down has no binding in battle.

## Testing
`npm run test:phantom` covers the eight scenarios in the issue, the wall and a combo.
