# Skill design

Frames are at 60 Hz (startup / active / recovery). Numbers are our game's values, not Toram's. Support skills are unchanged. The class equips no sub-weapon.

| Skill | Toram reference | Purpose | Animation | Frames | Damage (hits) | MP | Combo role | Mechanics |
|---|---|---|---|---|---|---|---|---|
| Earth Cleaver (kept) | Hard Hit, loosely | Bread-and-butter heavy, posture | Lift past shoulder, drop into a deep lunge | 20/6/26 | 125 (1) | 20 | Any | Posture 40 |
| Hammer Slam (new) | Hammer Slam | Punish a stunned foe | Sweeping arc, upright hop, blow, blade raised | 18/4/22 | 65 (1) | 16 | Any | x1.5 vs stunned; one free repeat |
| Lunar Slash (new) | Lunar Slash | Delayed pressure, combo setup | Leap, somersault, landing cut, level hold | 22/4/24 | 55 + 30 (2) | 26 | Any | Moon blade 18f later where swung; 4s charge for one follow-up |
| Sonic Blade (new) | Sonic Blade | Gap closer | Run, raise, vanish, low thrust | 20/4/22 | 70 (1), 95 when repeated | 18 | Any | Stops in front of the foe; again within 4s is Super Sonic Blade (+35%) |
| Storm Blaze (new) | Storm Blaze | Ranged answer | Gather at hip, throw the edge forward | 22/2/26 | 50 +12 per Wind (1) | 22 | Any | Wind max 5: +4 MP, +90 px travel each |
| Gladiate (new) | Gladiate | Defensive setup | Blade planted upright, braced | 12/1/14 | none | 0 | **Middle or finisher only** | 10s, 3 hits at -30%, +4 MP each, +3 MP per unused charge |
| Meteor Breaker (replaces Titan Smash) | Meteor Breaker | Finisher | Crouch, leap, land, drive in | 30/16/34 | 85 + 85 (2) | 38 | Any | I-frames f1-18; armor break; knockback on 2nd hit |

## Decisions of our own
- **Free Hammer Slam works once**, then costs MP again, so it cannot loop forever.
- **Gladiate cannot be refreshed** while active. Recasting plays the animation and changes nothing.
- **The moon follow-up** is spent by the next damaging skill other than Lunar Slash, since Two-Hand Sword has no sub-weapon.
- **Echoes** can be avoided by leaving the spot, blocked or evaded. A deflect negates one but does not counter. They still land if the caster is stunned.
- **Fatigue and Dizzy** are not implemented: the game has no such statuses.
- **Critical hits** do not exist here, so Hammer Slam's guaranteed critical became a damage multiplier.

## Rejected
| Skill | Why not |
|---|---|
| Cleaving Attack | Its identity is multi-target scaling; matches are 1v1 |
| Ogre Slash | Good candidate, but its delayed blast overlaps Lunar Slash and it needs a second stack economy |
| Garde Blade | The class already has a Shield block |
| Buster Blade, Aura Blade, War Cry, Berserk, Rampage | Buff layers that add little decision-making in a short duel |
| Astute, Trigger Slash, Spiral Air | Built around critical stats or attack MP recovery |
| Shut-Out | Needs Bleed, and its stun condition overlaps Hammer Slam |
| Sword Tempest | Overlaps Storm Blaze as the ranged option |
| Swift Attack | A kick, which does little for the weapon's identity |
