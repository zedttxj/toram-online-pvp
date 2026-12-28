# Katana skill effects

Code: `src/render/fx/katanaFx.ts` (strokes in `brush.ts`). Each effect is a pure function of the action frame and uses the same hit list as the damage.

| Skill | Colour | Look | Reference |
|---|---|---|---|
| Tenryu Ransei | Gold | A fast sword trail and a needle star per hit | Toram Tenryu Ransei clip |
| Zantei Settetsu | Cyan | The same, with trail directions matching its four strokes | Follows Tenryu, by request |
| Kasumisetsu Getsuka | Rose | A veil of broken arcs, a crossing cut per hit, petals on the follow-up | Toram Kasumisetsu clip |

Trails start 3 frames before their hit. Body animation is unchanged. Zantei Counter and Divine Slash are not affected.

Not yet checked in the browser: frame rate, contrast on each arena, and two casters at once.
