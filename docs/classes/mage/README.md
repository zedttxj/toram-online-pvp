# Mage

A Staff caster that controls space: poke with bolts, punish crowding with Impact, pin with Storm, dig in behind a Barrier, and build up one big Magic Cannon shot.

## Skills
| Key | Skill | Role | Why it was chosen |
|---|---|---|---|
| U | Magic: Arrows | Quick poke | Toram's basic magic projectile. Replaces Arc Bolt |
| hotbar | Magic: Lances | Heavy volley | Staff-boosted projectile. Replaces Arcane Nova and keeps its numbers |
| hotbar | Magic: Impact | Get-off-me pulse | Caster-centred, shown in the videos |
| hotbar | Magic: Storm | Area control | The one spell placed on the target |
| I | Magic: Magic Cannon | Signature finisher | Charge gameplay, shown in the videos |
| hotbar | Enchanted Barrier | Defence | Staff-only, shown in the videos |
| hotbar | Maximizer | MP recovery | Utility with its own presentation, shown in the videos |

## Values
This is not a balance pass. No other class, and no HP, MP pool, speed or auto attack, was changed.

| Skill | MP | Startup / active / recovery | Damage | Where the number comes from |
|---|---|---|---|---|
| Arrows | 18 | 14 / 9 / 18 | 3 x 23 | Arc Bolt (18 MP, 70) |
| Lances | 45 | 24 / 24 / 28 | 3 x 70 | Arcane Nova, unchanged |
| Impact | 22 | 8 / 4 / 18 | 55 | New default |
| Storm | 40 | 22 / 40 / 22 | 4 x 22 | New default |
| Cannon | 20 to charge, 0 to fire | 26 / 24 / 30 | 40 + 1.6 x charge%, up to 360 | New default |
| Barrier | 40 | 18 / 1 / 16 | 200 durability, 10 s | New default |
| Maximizer | 10 | 48 / 1 / 14 | +60 MP | New default |

The new defaults are untested for balance. Replacing the Mage's kit will change its matchups even though nothing else was touched.

## Game rules
- Magic Cannon: 100% in 8 s, then half speed to 200%. Each other spell adds 15%. 1 hit plus 1 per 50%. Over 100% it ignores auto-guard and Block. A cast broken before the beam leaves keeps the charge. The beam can be jumped or dodged.
- Impact: hits both sides; the next skill costs half MP; used again before that, it does half damage.
- Barrier: fixed where cast. Soaks all of a projectile, half of a melee hit. Inside it, casting is not flinched. Recasting moves it without repairing. MP from Maximizer and auto attacks repairs it.
- Default combos use Lances as the second skill, so no combo fires a weak Cannon by accident.
- With Knuckles or Arrows there are 11 choices for 10 hotbar slots, so Focus Stance is off the default bar. It can be assigned on the loadout screen.

## Left out
| Skill | Reason |
|---|---|
| Javelin, Blast, Crash, Burst | Overlap Lances, Storm and Impact |
| Wall | Another caster-centred hit next to Impact |
| Finale | Very long uninterruptible-style cast; needs a design of its own for 1v1 |
| Guardian Beam | Automatic follow-up attacks would complicate hit registration |
| MP Charge, Rapid Charge | Maximizer already covers MP |
| Chronos Shift | Magic Device only |
| Qadal, Magic Knife | HP sacrifice and a second auto attack; good later additions |
| Magic Mastery, Chain Cast, Power Wave | Passives; the game has no passive system |
