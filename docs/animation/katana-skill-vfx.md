# Katana skill effects

Code: `src/render/fx/katanaFx.ts` (strokes in `brush.ts`). Each effect is a pure function of the action frame and uses the same hit list as the damage.

| Skill | Colour | Look | Reference |
|---|---|---|---|
| Tenryu Ransei | Gold | A fast sword trail and a needle star per hit | Toram Tenryu Ransei clip |
| Zantei Settetsu | Cyan | The same, with trail directions matching its four strokes | Follows Tenryu, by request |
| Kasumisetsu Getsuka | Rose | A veil of broken arcs, a crossing cut per hit, petals on the follow-up | Toram Kasumisetsu clip |

| Shadowless Slash | Violet | Hairline cuts that hang on the target and flare on the sheath click | Judgement-cut iai, by request |
| Zantei Counter | Cyan | One long flat cut | |
| Garyou Tensei | Orange | A heavy descending crescent and split ground | |
| Triple Thrust | Crimson | A needle of force per stab, high, middle, low | |

Trails start 3 frames before their hit. Divine Slash is not affected.

## Shadowless body
Only Shadowless changes pose. The `saya` pose value puts the right hand on the hilt and the left on the scabbard; `bare` is how much steel shows (20 px at most). The blade is out by frame 3 after startup, slides home, and shuts on the last hit.

Not yet checked in the browser: frame rate, contrast on each arena, and two casters at once.
