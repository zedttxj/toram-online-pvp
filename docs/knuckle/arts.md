# Knuckles arts: what was built

Numbers are provisional and checked only against bots. They live in `src/data/knuckleArts.ts` and `src/data/skills.ts`.

| Change | How it plays |
|---|---|
| Strings that hold | Rush steps forward before its second half; flinch 16 → 24 frames |
| Pursuit Step | Press forward within 20 frames of a skill hit, once its hits are out: dash up to 180 px. 6 MP, 4 s cooldown |
| Slide | 8 → 6 MP, with a new 2.5 s cooldown |
| Abstract Step | Dodge during Rush, Triple Kick or Floating Kick after a hit lands: a ghost finishes the string at 60% damage. One evasion charge, 3 s cooldown. A skill can be cast at once after stepping out |
| Chariot | Press to charge (walk at 30%), press again from 45 frames or wait to 90. 420–600 px, 70–130 damage. Any clean hit breaks it. A full charge brings Fear |
| Asura Aura | 8 s: +10% damage, 20% less damage taken for 3 MP a hit, a phantom arm on auto attacks (which then restore no MP) |
| Asura released | After the stance ends, every auto attack in reach sends 8 phantom fists. 4 s, plus 1 s per strain |

## Differences from the proposal

- **Asura turned off** is a mode of its own, as requested: the barrage replaces the single "phantom hit on your next strike".
- **Slide** is not free. Free Slide took the mean bot win rate to about 60%, so it costs 6 MP.
- **Chariot's release** starts in 6 frames. A parry negates it but cannot counter it, and it does not reflect.
- **Floating Kick** is off the default hotbar (ten slots, eleven skills). It can be swapped back in the loadout screen.
  A hotbar layout saved earlier does not gain Chariot or Asura Aura by itself.

## Limits between the three

- Strain: each attack under Asura adds 1 (Chariot 2). From 4, an attack costs 3% max HP; at 6 the stance ends.
- Ghost and phantom fists only deal damage: no flinch, tumble, posture or MP. They can be blocked, dodged or parried.
- Invulnerability from Asura and from Abstract Step cannot come within 1 s of each other.
- Turning Asura off early grants no invulnerability.
- Fear cannot be applied while Asura is on, and a fighter is immune for 20 s after it.

## Bot measurements

Against main at `e1da40f`. Knuckles against seven classes, 200 matches each. Sword here uses Dual Sword.

| | Before | After |
|---|---|---|
| Mean win rate, standard AI | 30% | 47% |
| Mean win rate, opponent keeps distance | 23% | 36% |
| Rush hits on a foe that walks away | 4 of 6 | 6 of 6 |
| Rush hits on a foe that dodges when free | 3 of 6 | 5 of 6 |

Standard AI by class, after: Katana 16%, Sword 0%, Two-hand 47%, Halberd 69%, Mage 75%, Marksman 39%, Bowgun 86%.
Halberd, Mage and Bowgun are above the proposal's 65% ceiling and Sword is unchanged: the mean moved, the spread did
not close. Human matches are needed before tuning further.

## Cues and lighting

- While a dodge would leave a ghost: blue rings at the feet and a blue edge light.
- A diamond under Knuckles' feet fills while Abstract Step recovers and flares when it is back.
- Knuckles skills now light the fighters (`SKILL_LIGHT`); Asura, Chariot and Goliath also change the edge light.
  Goliath, Chariot, Geyser Kick and Asura leave glowing splits in the floor. Lighting needs WebGL, and
  `?lighting=off` turns the pass off.

