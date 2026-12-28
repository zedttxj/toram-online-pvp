# Character customization roadmap (issue #66)

## Before this work
Skin, complexion, 5 hairstyles, 8 hair colors, 4 eye shapes, 6 eye colors, 5 markings, height, build, outfit
sets and equipment slots, accessories and dyes. One face outline, no brows or expressions.

## Prototyped here
Everything is in the Appearance screen (Hair and Face tabs) and in battle. See
[hairstyle research](hairstyle-research.md) and [facial design guidelines](facial-design-guidelines.md).
Skin tones, outfits and dyes are unchanged from issue #60. New accessories: hairpin, ribbon.

## How it fits together
| Part | File |
|---|---|
| Hair styles and parts (ids) | `src/data/hair.ts` |
| Face options, expressions, directions | `src/data/face.ts` |
| Hair shapes, as data | `src/textures/hairArt.ts` |
| Face art | `src/textures/faceArt.ts` |
| Saved choices and repair of old saves | `src/core/appearance.ts` |

One body and skeleton; every option is a layer on the head. Second colors and under-hat versions are cut
from the hair shapes automatically.

## Priorities
| Order | Work | Why |
|---|---|---|
| 1 | Owner picks styles to keep and a face direction | Art polish shouldn't come before this |
| 2 | Play it in the real game, on a phone too | Nothing here has run in Phaser yet |
| 3 | Bake head textures only when worn | See cost below |
| 4 | Artist pass on textured and shaved styles, using Code My Crown as reference | Weakest at play size |
| 5 | Player feedback from this game's own players | None of the research is about them |
| Later | Smooth gradients, bending tails, expressions that react in battle, facial hair | Each needs new drawing techniques or rules |

## Cost
All head layers are generated at boot: about 320 more textures of 80x124 pixels than before, roughly 13 MB
of texture memory. Boot time and memory have not been measured on a device. A character uses only a handful,
so generating them on first use would remove most of this.

The Hair tab draws about 30 portraits at once. They are unshaded to keep them cheap.

## Issue #66 checklist
| Item | State |
|---|---|
| Existing features reviewed and documented | Done |
| Research and community feedback | Done, but none from this game's players |
| Categorized hairstyle proposal; several lengths and styles prototyped | Done |
| Facial research; three or more directions | Done |
| Eye, brow, mouth and expression variations | Done |
| Works with existing models | Refined model: yes. Classic and Canvas: no face shape or nose |
| Hair checked from multiple angles | Partly: the game has only a side view |
| Clipping and animation tested | Partly: checked by eye in stand-in renders, not in the game |
| Modular and maintainable | Done |
| Final recommendations documented | Done; face direction awaits the owner |
