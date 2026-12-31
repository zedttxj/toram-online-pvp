# Knuckles icon pilot (#67)

![Before and after, in the game](knuckle-pilot-comparison.jpg)

Skill list, desktop hotbar and upright-phone hotbar, captured from the game in a headless browser.

## Why Knuckles
Every Knuckles skill used the same code-drawn fist, so only a thin effect behind it told them apart.

## Weapon identity
Cloth-wrapped hands and feet with an orange band. No blades.

## One silhouette per skill
| Skill | Silhouette | What it says |
|---|---|---|
| Slide | Flat foot along the floor | Low dash |
| Rush | Three fists in a row | Many hits |
| Triple Kick | Three arcs, three feet | Three kicks |
| Shell Break | Fist through a cracked shield | Breaks armor |
| Sonic Wave | Open palm, rings going right | Projectile |
| Geyser Kick | Upward column with a foot on top | Launcher |
| Goliath Punch | Fist filling the frame, inner border | Heaviest hit |
| Energy Control | Crossed arms in a shell | Guard and counter |

## Rule found while testing
The battle HUD covers parts of each icon: the key (top left), the combo count (top right) and the MP cost
(bottom right). Keep the part that names the skill in the middle or lower left.

## Editing
The icons are drawn by `scripts/icons/knuckle.mjs`. Change it and run `node scripts/icons/knuckle.mjs`
(needs `rsvg-convert`).

## Not redrawn yet
Floating Kick, Chariot, Asura Aura, Pursuit Step, Energy Counter and the Knuckle Rush sub-weapon skill keep
their old icons until this pilot is approved.

## Not checked
A real phone, and whether players can name each skill without its label. Ask a few to try.
