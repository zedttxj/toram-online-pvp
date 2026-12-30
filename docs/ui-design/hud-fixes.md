# Battle HUD fixes: leaving a match, screen shake, ground height

Tested in Phaser 4.3.0 in headless Chromium (software WebGL), not on real hardware.

## Frozen frame after a match
- **Cause:** the HUD's scene shutdown handler reset `this.cameras.main`. Phaser has already
  destroyed the cameras by then, so it threw and stopped the game loop. It hit every exit
  from a battle: match end and Practice Escape.
- **Fix:** remove that line. Cameras are recreated on every scene start.
- **Also:** Escape on the result screen now returns to the menu (after the same 0.6 s lock
  as the buttons), and leaving Practice opens the menu rather than the previous result.

## Screen shake
Phaser scales a shake by the camera's size and twice by its zoom. The full-window HUD
made both large. The values in the game's effects are unchanged; `BattleScene` now
converts them so each shake is the size it is on the 1024x768 arena.

| Window | Before (px, sideways / up) | After |
|---|---|---|
| 1280x720 | 11 / 7 | 7 / 5 |
| 1920x1080 | 40 / 21 | 11 / 8 |
| 1440x900 at 2x | 50 / 42 | 7 / 6 |
| 2560x1080 | 93 / 36 | 12 / 8 |

Triggers: heavy or Smite hits by class (`data/fx.ts`, up to 0.007; Katana none), ground
slams and finishers (`render/fx/ClassFx.ts`, `mageFx.ts`), and two match events
(`core/Match.ts`). Durations are 60 to 180 ms.

## Ground height (desktop only)
The control band under the floor grew from 148 to 160 units, raising the floor 12 px at
720p and 18 px at 1080p. Wide monitors now keep at least 440 arena units of sky above
the floor (2560x1080 had 343). Phone layouts are unchanged.

The cost: 16:9 windows see 448 units of sky instead of 458.
