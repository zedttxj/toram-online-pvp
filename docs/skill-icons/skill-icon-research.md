# Skill icon research (#67)

## Audit of the current icons
Based on the code-drawn icons from the #39 patch. Recheck against `main`.

- **Katana skills look alike.** All eight share one blade; only a thin effect and a small mark differ.
- **The same problem repeats** for Dual Sword (two crossed blades), knives and magic orbs.
- **Too little survives at 30 px** (battle hotbar). Outlines, marks and thin effects blur.
- **Flat rendering.** No consistent light source or depth.
- **Weapon identity is weak** where weapons share art (Sword and Two-Handed use one blade).
- **Worth keeping:** badge shape plus color for category, and skill names under icons.

## References
| Source | What it offers | Use for us |
|---|---|---|
| [Ability icons for a mobile game](https://medium.com/@rikku316/how-to-make-ability-ui-icons-for-your-mobile-game-4329a2ae01b7) | Base icons on the ability's in-game VFX; keep a clear hierarchy between ability types | Match each icon to its animation |
| [Silhouette-first quality pass (Verdant Bound)](https://github.com/tehZevo/verdant-bound/issues/1308) | Read as a black shape first; one top-left light; motion accents | Adopt all three |
| [League of Legends icon study (thesis)](https://uu.diva-portal.org/smash/get/diva2:1769355/FULLTEXT01.pdf) | Compares icon revisions by complexity, color and readability | Review old and new side by side |
| [Toram Mononofu skill list (Coryn Club)](https://coryn.club/skill.php?tree=Mononofu) | Katana skill names and behavior | Reference for what skills do |

**Gap:** this pass used text sources. Toram's icon artwork was not visually studied, so nothing here claims how its icons look. Someone should review them in game and add observations (not copies). The same applies to other anime MMORPGs.

## Observations (general design judgment, to be tested)
- **Effective:** one large shape, a strong diagonal, high value contrast, motion that shows what the skill does.
- **Ineffective:** full characters, several small objects, thin lines, meaning carried by hue alone.

## Recommendations
1. Draw the **action**, not the weapon: path of the cut, number of hits, direction of movement.
2. Show weapon identity through a repeated motif and the path shape.
3. Use painted or cel-shaded image files. Code-drawn shapes have hit their limit.
4. Pilot on **Katana**: it has the most skills with distinct mechanics, so it is the hardest test.
