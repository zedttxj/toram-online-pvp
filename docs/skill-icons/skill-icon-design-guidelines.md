# Skill icon design guidelines (proposal, for review)

## Format
- Master 128×128 PNG, square. Test at 36 px (Hotbar menu) and 30 px (battle hotbar).
- Keep the focal shape inside the central 104×104, filling at least 60% of it.
- No text or numbers. The skill name stays in the UI.

## Rendering
- Dark, low-detail background; bright foreground; dark outline about 6 px at 128.
- Light from the top left. Cel shading: base, shadow, one highlight.
- One focal point, at most three elements: action, weapon, accent.
- Frame by category: melee cut corners, ranged diamond, spell hexagon, support octagon.

## Color
Category sets the background (red, gold, violet, teal). Element or status is an accent with its own shape (poison drop, lightning fork). Check every set in grayscale.

## Weapon identity
| Weapon | Motif | Movement |
|---|---|---|
| Sword | straight blade, crossguard | clean diagonal arc |
| Two-Handed Sword | oversized blade leaving the frame | heavy vertical drop, cracks |
| Katana | curved blade, scabbard | thin crescent, delayed cuts |
| Dual Sword | two blades | mirrored, crossing arcs |
| Mage | spell circle | radial, symmetrical |
| Marksman | arrowhead, sight ring | one long straight line |
| Halberd | axe-spear head | thrust or wide sweep |

## Katana pilot concepts
| Skill | Composition |
|---|---|
| Zantei Settetsu | Raised blade stopping an incoming strike, spark at the contact |
| Zantei Counter | One large return slash through a cracked armor plate |
| Shadowless Slash | Sheathed hilt with five offset cut lines |
| Triple Thrust | Three parallel points coming from behind a fading figure |
| Tenryu Ransei | Four slashes spiraling upward |
| Kasumisetsu Getsuka | Four cuts over a crescent moon, mist at the base |
| Garyou Tensei | One rising dragon-shaped arc |
| Divine Slash | Full-height vertical cut splitting the frame, the only white-gold background |

Zantei Counter and Divine Slash are follow-ups; give both a double border.

## Files
- Assets: `public/assets/icons/<weapon>/<skill_id>.png`, using the IDs in `src/data/skills.ts`.
- Docs and old/new comparison sheets: `docs/skill-icons/`.

## Review checklist
- Recognizable as a black silhouette at 30 px.
- No two Katana icons confused in grayscale.
- Tester can guess the action before reading the name.
- Approved before other weapons start.
