# Icons for every class (#67)

![Each class's hotbar in the game](all-classes-hotbars.jpg)

Every skill now has an image icon. Katana, Two-Handed Sword, Dual Sword and Mage kept theirs.

| Set | Identity |
|---|---|
| Sword | Straight blade, gold crossguard |
| Halberd | Axe-and-spike head, green tassel |
| Bow | Recurve bow, yellow-fletched arrows |
| Bowgun | Crossbow, short teal-fletched bolts |
| Knuckles | Cloth-wrapped hands and feet, orange band |
| Daggers | Short curved blade, violet grip |
| Soul skills | Blue-white flames |
| Stances and steps | A figure, no weapon |

- An inner border marks finishers and released charges.
- A charged skill and its release look different: the charge shows the weapon, the release shows the blast.
- The battle HUD covers the top corners and the bottom right, so the telling shape sits clear of them.

## Editing
`scripts/icons/` holds one file per set, plus the shared frame (`kit.mjs`) and weapons (`parts.mjs`).
Run `node scripts/icons/build.mjs` (needs `rsvg-convert`).

## Not checked
A real phone, and whether players can name skills without their labels.
