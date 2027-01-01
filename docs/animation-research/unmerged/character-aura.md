# Unmerged: Character aura and energy effects (#58)

`character-aura.patch` is the aura built for [#58](../../issues/58.md). **It is not in the game.**
After final review, on 2026-12-31, it was decided not to do this feature. It is kept here so it isn't lost.

| | |
|---|---|
| Based on | commit `d430d11` |
| Same code as | branch `feat/aura-v2`, commit `dad960d` (pull request #131) |
| Adds | An aura on every fighter, a Full / Low / Off setting, a prototype page (`/demos/aura.html`), `npm run test:aura` |
| Changes combat | No |
| Applies to `d430d11` | Yes |

## What was built

- Three phases: energy gathers in step during a windup, clashes briefly on release, then settles.
- Thin ribbons, small particles and floor effects, with a shape and motion per class.
- Restrained lighting: no standing light or body glow, floor effects under the contact shadows.

Design notes are in `docs/rendering/character-auras.md`, which the patch adds.

## Review history

1. First version: rings, particles, body glow and breathing.
2. Feedback: too much dissonance when casting. Reworked into the three phases.
3. Feedback: too dominant, washing out shadows and competing with skill effects. Lighting cut back.
4. Final decision: not to do the feature.

## What was measured

- Compared with the aura off over five skills, the last version brightened the area around the caster
  by 2.0 to 3.1 luminance levels out of 255, and the floor by 0.6 to 2.0. The version before it:
  16 to 22, and 12 to 29.
- On a software GPU with eight fighters, draw calls averaged 50 off and 67 full.
- It was never measured on real hardware.

## If it is picked up again

- Anticipation had become very subtle, most of all on Snipe, where the bow's own light is strong.
  `AURA.duck` in `src/data/auras.ts` controls that.
- The 5 failures in `npm run test:mage` also happen without this patch.

To read or try it:

```sh
git checkout -b character-aura d430d11
git apply /path/to/a/copy/of/character-aura.patch   # copy it out first: it isn't in that commit
```
