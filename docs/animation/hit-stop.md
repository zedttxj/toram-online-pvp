# Hit-stop and Katana motion (issue #77 feedback)

This replaces the `?impact=` prototype.

## Rules
| Moment | Pause (60 Hz frames) |
|---|---|
| Divine Slash's hit | 12 |
| Kasumisetsu Getsuka's extra cut (needs the Tenryu Ransei buff) | 9 |
| Zantei Settetsu's counter landing after a parry | 10 |
| Everything else, for every class | none |

- A pause comes from a confirmed hit (`hitstop` event from `Match`). A miss, dodge or block gives none.
- It holds the **drawing** of the attacker and target only, then catches up at half a frame per frame. The match, timers and inputs never stop.
- Values: `src/data/hitstop.ts`. Checks: `npm run test:hitstop`.

## Gameplay effect
The old freeze stopped the match on every hit, block and parry, and when a heavy skill started. Without it, attacks resolve sooner in real time and the input buffer (counted in match frames) no longer gains the frozen time.

## Motion
- Each cut travels hips, torso, shoulder, elbow, blade.
- Consecutive cuts are one curve through the next wind-up, with no stop in between.
- Wind-ups keep loading until the strike; the blade and hips carry past contact; recovery keeps settling.
- Divine Slash starts its draw 3 frames before the damage, so contact shows the blade out.

Changed: `render/katana.ts`. Other classes' poses are unchanged.
