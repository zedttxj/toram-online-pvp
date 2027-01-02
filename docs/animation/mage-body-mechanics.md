# Mage body mechanics (#95, first class)

Follows `architecture-research.md` (PR #113): options A, B and C, adopted on Mage only.

## New pose values, all default 0
| Value | Effect |
|---|---|
| `chest` | Upper torso bends against `lean` (arch or curl) |
| `pelvis` | Hip joints turn |
| `plant` | Feet stay put while `dx` moves the hips, and both reach the floor |

## Mage
Each cast winds up with the chest and hips one way and releases the other. Grounded casts with a stance plant their feet. Floating casts change the chest only.

![Before and after](images/mage-body-before-after.png)

## Checked
- Katana, Sword, Two-Hand, Halberd, Bowgun, Knuckle and Marksman solve to the same joints as before (idle, run and daggers-loadout skills).
- Mage joints move up to 7 to 15 px per cast.
- Not checked: in-game art (outfits, skirt and belt with `pelvis`; neck with `chest`), sprite model.

## Not done
Idle back foot, wider shoulders and hip profiles (option D), other classes.
