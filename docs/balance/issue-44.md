# Two-Hand Sword and Katana (issue #44)

Reproduce with `scripts/matchup.ts` (run command at the top of the file).

## Cause
Normal attacks dealt damage on the frame the button was pressed, while the swing animation was still starting. For a 36-damage, 120-range heavy blade that left no counterplay.

## Changes
| Item | Before | After |
|---|---|---|
| Two-Hand normal attack | Hits at once | 14-frame wind-up; being flinched, dodging, blocking or using a skill cancels it |
| Two-Hand normal attack range | 120 | 112 |
| Earth Cleaver startup / recovery | 20 / 26 | 28 / 30 |
| Hammer Slam startup | 18 | 22 |
| Katana normal attack range | 100 | 105 (still shorter than Two-Hand) |

The animation now raises the blade, holds, and swings so that contact lands with the damage. Meteor Breaker (which replaced Titan Smash) already has 30 frames of startup and is unchanged. Damage, HP and MP are unchanged.

## Interrupt immunity (all classes)
| Kind | What counts | Immune for |
|---|---|---|
| Flinch | A hit lock under 29 frames, normal attacks included | 5 s |
| Stun | A hit lock of 29 frames or more, and shield break | 30 s |
| Tumble | Posture break | 10 s |

The timer starts when the interruption lands. While immune, a hit does its damage but causes no lock or knockback, and posture stays full until the next hit after the immunity. Parry stagger and self-inflicted whiff recovery are not counted. Values are in `src/data/interrupts.ts`. The HUD shows the time left.

One consequence: in a multi-hit skill only the first hit flinches, so the target can act before the rest land.

## Results
| Katana win rate vs Two-Hand (400 matches) | Original | Wind-up and startup changes | Plus immunity |
|---|---|---|---|
| Game AI | 5% | 39% | 28% |
| Reactive test bot | 12% | 59% | 62% to 65% |

No further tuning was made: values that helped Katana against the game AI pushed the reactive bot past 67%.

Halberd, Marksman and Sword matchups were left for later.

## Limits of these numbers
- The game AI rarely reacts to wind-ups. The "reactive Katana" answers one after 15 frames and is only a rough stand-in for a player.
- 80 matches per pair in the tables is noisy, about 10 points either way.

## Original
```
## Katana vs Two-Hand Sword, game AI (400 matches)
Average length: 21.9 s
Katana: wins 5.0%, damage 636, skill hit rate 71.6%, missed 4.7/match, dodges 0.76, parries 1.18, out of own range 59.2%
Two-Hand: wins 95.0%, damage 946, skill hit rate 52.0%, missed 3.8/match, dodges 0.85, parries 0.00, out of own range 26.0%

## Katana vs Two-Hand Sword, reactive Katana (400 matches)
Average length: 23.6 s
Katana: wins 12.0%, damage 781, skill hit rate 72.5%, missed 5.2/match, dodges 0.70, parries 1.73, out of own range 60.3%
Two-Hand: wins 88.0%, damage 933, skill hit rate 42.1%, missed 4.8/match, dodges 0.72, parries 0.00, out of own range 25.2%

## Row win rate, game AI, 80 matches per pair
| | katana | sword | twohand | halberd | mage | marksman |
|---|---|---|---|---|---|---|
| katana | - | 3.8% | 3.8% | 45.0% | 10.0% | 0.0% |
| sword | 96.3% | - | 20.0% | 86.3% | 78.8% | 41.3% |
| twohand | 100.0% | 78.8% | - | 98.8% | 98.8% | 96.3% |
| halberd | 52.5% | 10.0% | 1.3% | - | 20.0% | 5.0% |
| mage | 91.3% | 18.8% | 0.0% | 87.5% | - | 45.0% |
| marksman | 95.0% | 50.0% | 1.3% | 92.5% | 46.3% | - |
```

## Current
```
## Katana vs Two-Hand Sword, game AI (400 matches)
Average length: 27.6 s
Katana: wins 27.8%, damage 881, skill hit rate 77.5%, missed 4.9/match, dodges 0.79, parries 1.47, out of own range 24.7%
Two-Hand: wins 72.3%, damage 873, skill hit rate 60.4%, missed 3.7/match, dodges 1.13, parries 0.00, out of own range 20.5%

## Katana vs Two-Hand Sword, reactive Katana (400 matches)
Average length: 27.1 s
Katana: wins 65.0%, damage 1073, skill hit rate 79.1%, missed 4.8/match, dodges 0.73, parries 2.48, out of own range 24.2%
Two-Hand: wins 35.0%, damage 724, skill hit rate 48.2%, missed 4.6/match, dodges 1.01, parries 0.00, out of own range 20.4%

## Row win rate, game AI, 80 matches per pair
| | katana | sword | twohand | halberd | mage | marksman |
|---|---|---|---|---|---|---|
| katana | - | 12.5% | 25.0% | 53.8% | 22.5% | 7.5% |
| sword | 90.0% | - | 66.3% | 91.3% | 80.0% | 33.8% |
| twohand | 73.8% | 30.0% | - | 90.0% | 93.8% | 71.3% |
| halberd | 43.8% | 11.3% | 6.3% | - | 30.0% | 15.0% |
| mage | 85.0% | 28.8% | 10.0% | 58.8% | - | 48.8% |
| marksman | 96.3% | 71.3% | 25.0% | 88.8% | 53.8% | - |
```
