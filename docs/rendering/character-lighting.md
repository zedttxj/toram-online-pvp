# Character materials, lighting and skill light (issue #41)

Drawing only. Nothing under `src/core/` changed, so hits, timing and damage are the same.

## How a character is drawn (WebGL)
1. The rig is drawn flat into a texture: albedo only.
2. The same parts are drawn again, each filled with its **material** and **body part** number.
3. One fragment shader (`src/render/lighting/shader.ts`) reads both and works out all shading.

The second picture is what lets the shader tell parts apart without normal maps or painted shadows.
It keeps working through turns, somersaults and knockdowns.

| Effect | How |
|---|---|
| Form shading | A part's edge away from the key light is darkened; the edge facing it is lifted |
| Contact shadow | A nearer part between a pixel and the light darkens it |
| Rim light | Just inside the outline on the back edge, colored by the arena's sky orb |
| Skill light | Up to 4 lights: colored edge facing the source plus a capped wash |
| Impact | Ring and white core where a strong hit lands, then the skill's color |
| Charge-up | Moving pattern and halo: flame, electric, arcane, wind or plain |
| Weapon glow | Done in the same shader, replacing the two Glow filters per fighter |

## Materials
| Material | Parts | Look |
|---|---|---|
| Cloth | torso, limbs, skirt, cape, soft hats | cool shadow, faint highlight |
| Skin | face, hands | warm shadow |
| Hair | hair | cool shadow and a highlight band |
| Metal | plate trim, pauldron, greaves, plate bracers | strong two-tone and a slow glint |
| Leather | boots, scabbard, hilt, leather bracers | medium highlight |
| Weapon | blades, shafts | bright edge on pale steel only |
| Flat | eyes, markings | left alone |

To give a new texture a material, add it to `materialOf` in `materials.ts`.

Albedo additions, all flat color: hems, seams, a buckle, boot soles, greaves for Sword, Two-Hand
and Halberd, and bracers (plate for those three, leather for Katana and Marksman).

## Which skills light up
`src/data/lighting.ts` gives each skill a **power** and an element.

| Power | Response |
|---|---|
| 0 | Nothing: normal attacks, plain arrows and knives |
| 1 | A short light where it lands |
| 2 | Caster charges up, ground pool, mark on the target |
| 3 | The same, wider and brighter (Meteor Breaker, Magic Cannon, Garyou Tensei, Divine Slash, Death Reception) |

The color is the skill's effect color from `data/fx.ts`. A heavy or Smite hit earns at least a short flash.
Projectiles, the cannon beam, storm areas, barriers, charge orbs and Saber Aura light whoever is near.

## Settings (`LIGHTING` in `data/lighting.ts`)
`supersample`, `rim`, `skill`, `impact` (lower for less flashing) and `jitter`.
Add `?lighting=off` to the address to compare without the shader.

## Cost
- Per fighter: two 600 x 540 texture draws and one shader pass over the same area, which skips
  everything outside the character's bounds.
- In a software-rendered test a Practice frame took about 110 ms against 63 ms without it.
  Software rendering exaggerates fill cost; **this has not been measured on a real GPU**.
- Script time rose from about 0.2 to 0.8 ms per frame.
- If it is too slow, set `supersample: 1` first.

## Limits
- Canvas has no shaders: it shows the new armor and seams, with no lighting.
- Teleport and dash afterimages stay flat silhouettes.
- Lights do not fall on the background, except the ground pool.

## References
- Mitchell et al., *Illustrative Rendering in Team Fortress 2*: rim light for silhouettes,
  cool shadows, a different response per material.
  https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf
- Motomura, *Guilty Gear Xrd's Art Style*: a fixed light per character, painted shade colors
  instead of darker-only, warm skin shadows. https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf
- Sprite rim light without normal maps (light a pixel whose neighbor toward the light is empty):
  https://forum.defold.com/t/sprite-tinting-and-rim-lighting-how-to/69969
- Riot's VFX style guide: stronger effects only for stronger attacks, readability first.
  https://nexus.leagueoflegends.com/wp-content/uploads/2017/10/VFX_Styleguide_final_public_hidpjqwx7lqyx0pjj3ss.pdf

These are written sources. No gameplay video was watched for this work.
