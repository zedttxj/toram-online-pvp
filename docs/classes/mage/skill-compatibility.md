# Weapon restrictions

The game has no separate main-weapon system. The Mage class stands for a **Staff** main weapon (`data/compatibility.ts` marks this as provisional). Restricted skills are granted only through `CLASSES.mage`, so no other class can get them. Sub-weapons (Knuckles, Arrows, Daggers) do not change which Mage skills are available. No Magic Device exists here as main or sub.

| Skill | Toram restriction (Coryn) | Mage (Staff) | Decision |
|---|---|---|---|
| Magic: Arrows | All weapons | Yes | Include |
| Magic: Lances | All weapons | Yes | Include |
| Magic: Impact | All weapons | Yes | Include |
| Magic: Storm | All weapons | Yes | Include |
| Magic: Magic Cannon | All weapons | Yes | Include |
| Maximizer | All weapons | Yes | Include |
| Enchanted Barrier | Staff or main Magic Device. Official: not usable with a sub Magic Device | Yes | Include |
| Magic: Guardian Beam | Staff or main Magic Device | Yes | Exclude (design) |
| Magic: Javelin, Wall, Blast, Burst, Crash, Finale | All weapons | Yes | Exclude (design) |
| MP Charge, Chain Cast, Power Wave | All weapons | Yes | Exclude (design) |
| Magic Mastery | Staff or main Magic Device | Yes | Exclude (passive) |
| Rapid Charge | Staff or Magic Device | Yes | Exclude (passive) |
| Magic Knife, Qadal | Staff only | Yes | Exclude (design) |
| Chronos Shift | Main Magic Device only | No | Exclude |

Skills "available with all weapons" in Toram are still Mage-only here: giving them to other classes was outside this task.
