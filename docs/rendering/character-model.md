# Character body model

Drawing only. No combat file changed, and the skeleton's joints are the same, so hits, timing and
hurtboxes are unaffected.

`?model=classic` shows the previous model. It matches the old build pixel for pixel on the test sheets.
Canvas always uses it, because Phaser can only draw `Mesh2D` with WebGL.

## How it works
| Piece | Method |
|---|---|
| Arms, legs, neck, trunk | Skinned strips. One continuous line runs through shoulder, elbow and wrist (or hip, knee and ankle) and rounds the middle joint, so bends neither gap nor collapse |
| Sleeves, trousers, boot legs | The same line with a wider profile, so cloth can't fall inside the skin under it |
| Skirts, hakama, robe | The hem is carried by the legs; long robes also wrap the knees |
| Cape | A seven-link chain using the existing drag spring. No physics simulation |
| Breastplate, pauldrons, greaves, bracers | Rigid sprites on one bone; they never deform |
| Head, hands, feet | New art. Hands turn with the forearm |

The far arm is split: its upper arm is behind the body, its forearm in front, so a two-handed grip shows.

## Files
- `render/body/geometry.ts`: bone lines and strips (no Phaser)
- `render/body/mesh.ts`: `Mesh2D`, ink outline, material keys
- `render/body/outfits.ts`: body profiles and one outfit per class
- `render/body/textures.ts`: head, hands, feet, armor
- `render/rig.ts`: chooses the model

## Customization
Skin tone, complexion, hair, eyes, markings, height and build, plus clothing: six slots (headwear, chest,
gloves, legwear, boots, cape), one accessory, and optional cloth and trim dyes. All of it is cosmetic.
Weapons, scabbard and grip still follow the combat class.

| File | Holds |
|---|---|
| `data/cosmetics.ts` | Slot, set, accessory, complexion and dye lists. Names only |
| `core/appearance.ts` | What is saved. Old or damaged saves are repaired field by field |
| `render/body/outfits.ts` | `SET_ART`: each set's shapes and colors, and `dress()`, which resolves a look |

Every slot defaults to `class`, so an untouched or older save looks exactly as before, including player
two's trim color. A chosen set brings its own colors; a dye overrides either.

To add a set: add its id, name and slots to `SET_IDS` and `SETS`, then its art to `SET_ART` (sleeve,
trouser and boot ranges run 0 root, 1 middle joint, 2 end). The menu lists it by itself. Headwear also
needs `hat-<id>` and `hattrim-<id>` textures, and a line in `lighting/materials.ts` if it is metal or
has overlapping layers. A new body shape is a new profile.

The Appearance screen tries changes on a draft. Confirm saves it; Cancel or Esc discards it.

Hair is built from four parts (`data/hair.ts`, shapes in `textures/hairArt.ts`) and the face from separate
options (`data/face.ts`, `textures/faceArt.ts`). See `docs/character-design/character-customization-roadmap.md`.

## Comparisons
![Classes](model/classes-close.png)
![Deep bends](model/deep-bends.png)
![Poses](model/poses.png)
![Customization](model/customization.png)

## Testing
- All 12 class and sub-weapon kits, every skill in their pools, movement, block, dodge, stun, tumble and death:
  no non-finite vertices and no WebGL errors (every 4th pose drawn).
- Title, Loadout, Appearance, Practice and Battle run in headless Chromium with no page errors, including
  the Canvas fallback.
- `npm run build` passes.
- These checks do not measure joint gaps or clipping; those were judged by eye on the sheets.

## Performance
All figures are from **software rendering** (SwiftShader). **Nothing has been measured on a real GPU or phone.**

| Measure | Classic | New |
|---|---|---|
| Draw calls, two fighters | 10 | 10 |
| Vertex data per frame | 13 KB | 151 KB |
| Triangles per fighter, both outline and fill | (sprites) | about 640 |
| Posing, two fighters (CPU) | about 0.1 ms | about 0.2-0.6 ms |
| Lit drawing alone, two fighters | 0.6-1 ms | 8-40 ms, very noisy |
| Practice / Battle frame rate | 16.8 / 15.0 fps | 15.8 / 15.5 fps |

The last two rows disagree: the isolated benchmark shows a large cost, whole-game frame rate hardly any.

## Recommendations
1. Profile a low-end phone before release. Compare with `?model=classic`.
2. If it is too slow: lower the segment count in `ribbon`, drop the separate ink mesh in favor of an outline
   in the lighting shader, or lower `LIGHTING.supersample`.
3. Reuse vertex arrays in `geometry.ts` if garbage collection shows up: it allocates points every frame.
4. Each dash afterimage builds a whole rig. A pooled copy would help on weak devices.

## Limits
- Flat 2D side view: no true 3D volume, and a fully folded joint overlaps itself.
- Weapons and hair keep their earlier art.
- The classic model (and so Canvas) has no art for individual legwear, boots or gloves. It shows a set's
  headwear, cape and colors, over the torso and skirt of the nearest class (`SetArt.classic`).
