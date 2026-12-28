# Durability and balance overhaul (issue #51)

Reproduce with `scripts/balance.ts` (run command at the top of the file). All figures are AI against AI with the combo system.

## Decisions
| Item | Change |
|---|---|
| HP | Katana 2850, Sword 3150, Two-Hand 3200, Halberd 3300, Mage 2550, Marksman 2700 (`data/classes.ts`) |
| HP bar | `hpSegments` cells per class (5 to 7). Display only; damage is continuous and nothing heals at a boundary |
| Round timer | 99 s to 240 s (`config.ts`) |
| Class attack damage (auto and class skills) | Katana x1.12, Sword x1.07, Two-Hand x0.80, Halberd x0.92, Mage x1.08, Marksman x1.11 |
| Flat defensive values, x3 to match HP | Shield 900 (+1.35/frame), Enchanted Barrier 600 (repair 3 per MP), Shining Cross regen 15/s, Saber Aura drain 27/s |

Sub-weapon skills and damage over time are unchanged. Tags that use a percentage of max HP scale by themselves. Two damage numbers that lived in combat code (Magic Cannon per charge, Kasumisetsu's extra hit) now live in `data/skills.ts`.

Two-Hand has less HP than a straight x3 (3450) so that its damage cut could be smaller and it keeps the hardest hits.

## Summary
| | Before | After |
|---|---|---|
| Average match | 23.6 s | 78.1 s |
| Burst in 3 s, average share of max HP | 26-33% | 11-13% |
| Class win rates | 27-70% | 47-54% |
| Decided on time | 0% | 0% |

## Still open
1. **Matchups.** Class averages are close but pairs are not: Mage beats Marksman almost always, and Marksman beats Katana and Sword heavily. These come from how the kits interact; damage numbers alone won't fix them.
2. **Sub-weapons.** Sword/Daggers wins very rarely (already true before). Halberd/Arrows stays far above Halberd/Daggers. Sword/Dual Sword rose from 53% to 88% in the longer fights; Dual Sword is due for a rework.
3. **Combos cut short** (50-80%). Running out of MP is the main visible cause (73 refusals per match). Faster recovery raised completion only a few points and upset class balance, so MP is unchanged.
4. **Interruption immunity** refuses about 99 interrupts per match; the 5 s / 10 s / 30 s timers matter more in long fights.
5. **Human playtesting** has not been done. The AI rarely dodges on reaction, so real matches will likely differ and may run longer.

## Before
1800 matches, timer 99 s. Average length 23.6 s, decided on time 0%.

| Class | HP | Win | Damage/min | Time to defeat | Burst 3 s (avg / 95th) | Biggest hit 95th | Auto / skill / DoT | Combos finished | cut short | Healed/match |
|---|---|---|---|---|---|---|---|---|---|---|
| katana | 950 | 34% | 1839 | 24.5 s | 31% / 44% | 7% | 2% / 96% / 2% | 34% of 5.8 | 59% | 0 |
| sword | 1050 | 27% | 1933 | 21.7 s | 33% / 47% | 8% | 20% / 70% / 10% | 32% of 8.6 | 64% | 3 |
| twohand | 1150 | 69% | 2183 | 24.3 s | 26% / 37% | 11% | 15% / 84% / 0% | 24% of 8.3 | 69% | 1 |
| halberd | 1100 | 50% | 1975 | 25.4 s | 30% / 44% | 9% | 12% / 79% / 9% | 35% of 7.8 | 59% | 0 |
| mage | 850 | 50% | 2137 | 24.4 s | 31% / 48% | 7% | 7% / 93% / 1% | 58% of 8.9 | 36% | 0 |
| marksman | 900 | 70% | 2859 | 21.6 s | 29% / 49% | 8% | 8% / 92% / 0% | 37% of 7.8 | 55% | 0 |

Defence, per match: interrupt resisted 29.94, no mp 17.57, guard 0.74, evade 1.30, parry 0.70, posture break 1.35, block / barrier soak 3.24, resisted 0.11, barrier broken 0.18, shield break 0.01

| Row win rate | katana | sword | twohand | halberd | mage | marksman |
|---|---|---|---|---|---|---|
| katana | - | 58% | 37% | 37% | 32% | 7% |
| sword | 45% | - | 35% | 30% | 35% | 5% |
| twohand | 62% | 72% | - | 57% | 92% | 63% |
| halberd | 57% | 87% | 38% | - | 48% | 12% |
| mage | 77% | 68% | 10% | 42% | - | 58% |
| marksman | 92% | 97% | 33% | 82% | 45% | - |

## After
1800 matches, timer 240 s. Average length 78.1 s, decided on time 0%.

| Class | HP | Win | Damage/min | Time to defeat | Burst 3 s (avg / 95th) | Biggest hit 95th | Auto / skill / DoT | Combos finished | cut short | Healed/match |
|---|---|---|---|---|---|---|---|---|---|---|
| katana | 2850 | 52% | 2002 | 77.4 s | 12% / 17% | 2% | 2% / 94% / 3% | 25% of 17.5 | 71% | 0 |
| sword | 3150 | 47% | 2139 | 74.3 s | 12% / 17% | 3% | 26% / 67% / 8% | 20% of 27.8 | 79% | 18 |
| twohand | 3200 | 47% | 1930 | 77.4 s | 11% / 15% | 3% | 19% / 81% / 0% | 18% of 28.4 | 80% | 1 |
| halberd | 3300 | 54% | 1853 | 87.9 s | 11% / 17% | 2% | 15% / 76% / 9% | 31% of 26.3 | 67% | 1 |
| mage | 2550 | 49% | 1962 | 82.2 s | 12% / 18% | 3% | 10% / 89% / 1% | 48% of 26.6 | 50% | 0 |
| marksman | 2700 | 51% | 2353 | 70.4 s | 13% / 20% | 3% | 16% / 84% / 0% | 20% of 23.6 | 78% | 0 |

Defence, per match: interrupt resisted 98.99, no mp 73.17, guard 2.65, evade 6.96, parry 2.18, posture break 5.09, block / barrier soak 10.94, resisted 0.26, barrier broken 0.00

| Row win rate | katana | sword | twohand | halberd | mage | marksman |
|---|---|---|---|---|---|---|
| katana | - | 60% | 75% | 58% | 38% | 25% |
| sword | 37% | - | 73% | 47% | 53% | 27% |
| twohand | 20% | 30% | - | 47% | 92% | 43% |
| halberd | 32% | 57% | 40% | - | 68% | 57% |
| mage | 65% | 35% | 20% | 23% | - | 97% |
| marksman | 87% | 82% | 52% | 35% | 3% | - |
