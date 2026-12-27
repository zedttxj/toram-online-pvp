# Animation research and handoff (issue #23)

Everything known about the character animation work: what was asked, what was built, what the
evidence is, and what is left. Written so that someone who has never seen the issue tracker can
continue it.

## Where to look
| You want | Read |
|---|---|
| Status, acceptance criteria, open work, moving the issue | [HANDOFF.md](HANDOFF.md) |
| How the animation code works and how to add to it | [architecture.md](architecture.md) |
| How each weapon moves today, and its gaps | [weapon-comparisons.md](weapon-comparisons.md) |
| Toram footage: what was studied, what is still to watch | [reference-videos.md](reference-videos.md) |
| Numbers for every skill, and pose sheets | [measurements.md](measurements.md) |
| Body mechanics and timing principles | [principles.md](principles.md) |
| Dual Sword footage notes | [dual-sword.md](dual-sword.md) |
| Copies of the issues | [../issues/](../issues/README.md) |
| Work that never got merged | [unmerged/](unmerged/README.md) |

Related notes elsewhere: [Katana](../katana/design.md), [Two-Hand Sword](../weapons/twohand/README.md),
[Mage](../classes/mage/README.md), [character model](../rendering/character-model.md),
[lighting](../rendering/character-lighting.md).

## Scripts
| Command | Does |
|---|---|
| `sh scripts/animation-report.sh` | Measures every skill animation and redraws the pose sheets. Run it after changing `src/render/` |
| `node scripts/export-issues.mjs 23 19 21` | Refreshes the copies in `docs/issues/` |

## Findings in short
- Katana, Dual Sword, Two-Hand Sword and Mage have their own choreography, informed by Toram recordings.
- Halberd, one-handed Sword, Marksman and Knuckles still use shared key poses, and no footage of them has been studied.
- Haste Stance, Focus Stance, Shadow Step and Knife Combat play an attack swing for most classes.
- Dodge and block are shared by most classes.
