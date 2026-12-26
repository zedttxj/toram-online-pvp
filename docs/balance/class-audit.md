# Class identity and combat balance audit (issue #53)

This audit sets out class identities as a foundation for future reworks. It implements none
of them and changes no game code or balance values.

| Companion | Contents |
|---|---|
| [class-audit-results.md](class-audit-results.md) | Full simulation output, generated from commit `1f3c863` |
| [class-audit-references.md](class-audit-references.md) | Toram mechanics and animation references |

## How to read this

Every class section is split into four labelled blocks:

| Block | What it is | How much weight it carries |
|---|---|---|
| **Code** | Read from the source at `1f3c863` | Fact about the current build |
| **Measured** | Output of the headless simulation | Fact about the simulation, **not about player-versus-player balance** |
| **Assessment** | The auditor's judgement | Open to disagreement |
| **Proposed** | Ideas for future issues | **Not approved, and not to be implemented from this document** |

Proposals name no damage, range or timing values. Those belong to the issue that takes a
proposal up.

### About the AI win rates

- Both sides are bots using default combos. The game AI picks skills at random.
- "Reactive AI" is a test-only bot that also dodges, blocks or parries wind-ups after 0.25 s
  and jumps over projectiles. It is still not a player.
- With other random seeds the overall figures moved by up to 3 points. That is how stable
  the simulation is, not how accurate it is about real matches.
- The game was not run in a browser, so feel and animation were not judged by eye.

## Summary

| Class | Kit (Code) | AI win % (Measured) | First step (Proposed) |
|---|---|---|---|
| Sword | 2 class skills | 5 to 56 by sub-weapon | Class skills of its own |
| Two-Hand Sword | Complete | 72 | Playtest before any change |
| Katana | Complete | 32 | Review the forced dagger penalty |
| Mage | Complete | 44 to 59 | AI skill choice |
| Halberd | 2 class skills | 90 with Arrows, 34 with Daggers | Playtest the normal attack |
| Marksman | 2 class skills | 60 | Wait for the Bow/Bowgun split |

## Across all classes

**Code**

1. Daggers cut every user's normal attack to 30%. Katana can equip nothing else
   (`compatibility.ts`), so outside Knife Combat it does 9.8 damage per second.
2. Every class has the same 48-frame normal-attack cooldown. `motionSpeedMultiplier` is 1
   for all and only affects walking.
3. Only Two-Hand has a normal-attack wind-up (14 frames). Others land on the press.
4. Mage and Marksman normal attacks are 110-range melee hits (`Match.autoStrike`), though
   Marksman animates a bow shot.
5. Projectiles only fly level. They have no vertical velocity.
6. All classes regenerate 4.8 MP per second and share a dodge with 14 invulnerable frames
   that cannot cancel a skill.

**Measured: what holds the dagger kits down** (game AI, one change at a time, win %)

| Change (in memory only) | Sword | Halberd | Katana |
|---|---|---|---|
| None | 5 | 34 | 32 |
| No 30% penalty | 5 | 43 | 37 |
| AI cannot switch Knife Combat on with the sub key | 12 | 36 | 46 |

**Assessment.** The penalty is real but is only part of the reason. Neither change explains
Sword + Daggers. Daggers also give no sub-key skill, so the default combos differ.

**Proposed.** Review daggers as one topic: the penalty, Katana's choices and Sword + Daggers.

## Baseline (Code, except damage per second which is derived from it)

| Class | HP | MP | Walk speed | Auto reach | Auto damage/s | MP per auto hit | Defence |
|---|---|---|---|---|---|---|---|
| Katana | 950 | 100 | 5.2 | 105 | 9.8 (daggers forced) | 6 | Zantei parry |
| Sword | 1050 | 100 | 4.8 | 100 | 30 (Dual 39, daggers 9) | 6 | Auto-guard: 15% chance, 50% less |
| Two-Hand | 1150 | 90 | 4.0 | 112 | 45 (after wind-up) | 8 | Shield 300, blocks 90% |
| Halberd | 1100 | 95 | 4.4 | 150 | 35 (daggers 10.5) | 7 | Auto-guard: 22% chance, 40% less |
| Mage | 850 | 140 | 4.3 | 110 | 22.5 (daggers 6.7) | 7 | Barrier |
| Marksman | 900 | 110 | 4.9 | 110 | 25 | 6 | None |

## AI results (Measured)

Win % against all other classes, 200 matches per pair. Not a PvP tier list.

| Kit | Game AI | Reactive AI | Mean gap (px) | Damage from autos |
|---|---|---|---|---|
| Halberd + Arrows | 90 | 94 | 141 | 26% |
| Two-Hand | 72 | 71 | 95 | 26% |
| Marksman + Arrows | 60 | 43 | 223 | 11% |
| Mage + Arrows | 59 | 46 | 174 | 11% |
| Sword + Arrows | 56 | 62 | 120 | 22% |
| Sword + Dual Sword | 55 | 73 | 122 | 31% |
| Mage + Daggers | 45 | 29 | 168 | 1% |
| Mage + Knuckles | 44 | 36 | 167 | 14% |
| Sword + Knuckles | 38 | 58 | 118 | 30% |
| Halberd + Daggers | 34 | 34 | 138 | 5% |
| Katana + Daggers | 32 | 43 | 116 | 3% |
| Sword + Daggers | 5 | 9 | 124 | 4% |

"All other classes" is weighted by the number of kits, so classes with more sub-weapons
count for more as opponents.

## Class reviews

### Sword (dedicated review)

**Identity (Proposed).** The adaptable duellist: medium speed and reach, short commitments,
and a playstyle shaped by the sub-weapon.

**Code**

| Aspect | Current |
|---|---|
| Movement | Walk 4.8; only Dual Sword adds movement skills |
| Commitment | Trigger Slash 37 frames in all, Arcane Cross 52 |
| Normal attack | Instant, 100 range, the shortest of any class |
| Skills | Trigger Slash, Arcane Cross, plus the sub-weapon's (Dual Sword adds 7) |
| Damage profile | Steady; burst from Poison Death Reception (Arrows) |
| Animation | No Sword module; non-dual skills use two generic cuts |

**Measured**
- Trigger Slash does 5.4 damage per MP; Poison Death Reception 248 damage with poison.
- By sub-weapon: Arrows 56, Dual Sword 55, Knuckles 38, Daggers 5. With the reactive AI,
  Dual Sword rises to 73 and Knuckles to 58.
- Knuckle Rush hits out to 90, less than the normal attack's 100.

**Assessment**
- Strengths: most sub-weapon choice, efficient cheap poke, a full Dual Sword kit.
- Weaknesses: shortest reach; no gap closer or defensive skill without Dual Sword.
- Identity comes from the sub-weapon, not the class.
- Missing: gap closer, defence or counter, a setup skill, sword-and-board play.

**Proposed**
- [Rework] Two or three class skills that work with any sub-weapon. Toram candidates:
  Rampage, Shut-Out, Aura Blade, Swift Attack.
- [Rework] Dedicated non-dual animations.
- [Tune] Understand Sword + Daggers before changing any Sword values.

### Two-Hand Sword

**Identity.** As documented in `docs/weapons/twohand/`: slow, committed blows that reward
setup, with a Shield block.

**Code**

| Aspect | Current |
|---|---|
| Movement | Slowest walk (4.0); closes with Sonic Blade or Shadow Step |
| Commitment | Longest: Earth Cleaver 64 frames, Meteor Breaker 80 |
| Damage profile | Burst; Hammer Slam gains on stunned foes |
| Defence | Shield, Gladiate, most HP |

**Measured**
- 72 with the game AI, 71 with the reactive AI.
- Cleaver 125 damage at 6.3 per MP, Meteor Breaker 170.

**Assessment**
- Strengths: most HP, strong burst, a real block. Weaknesses: slow and punishable, no sub-weapon.
- The result may overstate the class: issue #44 saw large swings from reaction alone.
- AI concern: it blocks a random half of threats and holds the shield regardless of timing.

**Proposed**
- No rework. Playtest before any value change.

### Katana

**Identity (Proposed).** Fast parry-and-punish striker: stillness, sudden cuts and
stack-based finishers.

**Code**

| Aspect | Current |
|---|---|
| Movement | Fastest walk (5.2); Triple Thrust blinks behind |
| Skills | Zantei, Shadowless, Triple Thrust, Tenryu, Kasumisetsu, Garyou / Divine |
| Range | 120-140, except Triple Thrust (blink) and Divine Slash (170) |
| Defence | Parry, Kasumisetsu damage reduction, 950 HP |
| Resources | MP through Knife Combat; stacks and the Ransei buff reward sequencing |

**Measured**
- 32 with the game AI, 43 with the reactive AI, 46 if the AI cannot switch Knife Combat on.
- Zantei lands on 44% of uses. Garyou fires about once in ten matches.
- Damage per MP with no stacks or buffs: Garyou 1.6, Tenryu 2.3.

**Assessment**
- Strengths: the deepest sequencing and the only parry. Weaknesses: short reach, low HP,
  weak normal attack.
- A parry class is hurt more than others by a bot that parries at random, so the low result
  says little about its strength between players.
- Garyou and Tenryu are built around stacks, so their unstacked efficiency is not a concern alone.
- Missing: nothing urgent. Deferred items are in `docs/katana/design.md`.

**Proposed**
- [Tune] Decide whether Katana may equip nothing, or whether the 30% applies only in Knife Combat.

### Halberd (future rework assessment)

**Identity (Proposed).** A reach and tempo controller: strongest at spear-tip distance, weak
once an opponent gets inside, with buffs that trade safety for speed.

**Code**

| Aspect | Current |
|---|---|
| Movement | Walk 4.4, no movement skill |
| Skills | Sweeping Crescent, Dragon Lance, one sub-weapon skill |
| Range | Auto 150 (38 more than any other), Crescent 175, Lance 240 (only Phantom Slash, 250, is longer) |
| Inside reach | Nothing is weaker at point-blank |
| Defence | 1100 HP, auto-guard |
| Animation | No module; two generic sweeps |

**Measured** (Halberd + Arrows, game AI, one change at a time)

| Change (in memory only) | Win % |
|---|---|
| None | 90 |
| Normal attack damage removed | 61 |
| Normal attack reach cut to 110 | 76 |
| Crescent reach cut to 125 | 83 |
| Lance reach cut to 140 | 86 |
| No auto-guard | 88 |

These are probes to find a cause, not suggested values.

**Assessment**
- In simulation the normal attack is the largest factor: instant, at the longest reach, so
  bots walk in and are hit first. Players who bait and jump may fare very differently.
- Halberd + Daggers wins 34%, but differs in sub skills as well as the normal attack.
- Strengths: reach, sturdiness. Weaknesses: none designed in, which is itself the gap.
- Missing: anti-rush, mobility, a setup-and-payoff pair, its own animation.

**Proposed**
- [Tune] Playtest the normal attack. If it dominates there too, consider counterplay such as
  a visible wind-up or weaker damage at point-blank.
- [Rework] Scope below. Toram behaviour is from the references file; "Fit" is our proposal.

| Role (Proposed) | Toram skill | Toram behaviour | Engine today (Code) |
|---|---|---|---|
| Fast poke | Flash Stab | Quick single thrust | Supported |
| Anti-rush | Dragon Tail | Spin around the user | `around` exists |
| Mobility | Dragon Tooth | Leap to the target and back | `teleportAt`; a visible leap is new |
| Area denial | Dive Impact | Ground strike, delayed blast | `echo` covers much of it |
| Payoff | Strike Stab | Three thrusts, stronger on ailments | `vsStunned` covers part |
| Tempo | Godspeed Wield or Quick Aura | Faster attacks at a cost | Attack speed is new |
| Resource | War Cry of Struggle | Restores MP | `restoreMp` covers much of it |

### Mage

**Identity.** As documented in `docs/classes/mage/`: space control and a charged finisher.

**Code**

| Aspect | Current |
|---|---|
| Range | Arrows and Lances cross the arena |
| Commitment | Lances 76 frames, Maximizer 63; Impact 30 |
| Defence | Barrier, Impact; lowest HP (850) |
| Resources | 140 MP, Maximizer, Impact discount |

**Measured**
- Arrows sub 59, Daggers 45, Knuckles 44. With the reactive AI: 46, 29, 36.
- The AI lands Knuckle Rush on 15% of uses and Impact on about 20%.

**Assessment**
- Strengths: range and area control. Weaknesses: fragile, slow casts.
- Counterplay: jump or dodge level bolts, interrupt casts.
- AI concern: casts short-range skills from far away.

**Proposed**
- Fix AI skill choice before judging balance.
- Later, decide whether the staff's normal attack should fire a bolt.

### Marksman

All figures are provisional. **Do not tune it, or anything against it, before the split.**

**Code**

| Aspect | Current |
|---|---|
| Skills | Piercing Shot, Rain Volley, Arrow Shot (sub), 3 shared support skills |
| Movement | Walk 4.9; only Shadow Step repositions |
| Commitment | Piercing Shot 34 frames, Rain Volley 72 |
| Normal attack | Melee hit at 110, animated as a bow shot |

**Measured**
- 60 with the game AI, 43 with the reactive AI.

**Assessment**
- Strengths: arena-wide shots; piercing ignores auto-guard.
- Weaknesses: every shot is level and can be jumped; little defence.
- Much of the game-AI result comes from bots not jumping.
- Rain Volley is four level arrows, not rain.

**Proposed**
- Replace with Bow and Bowgun, below. Not part of this issue.

## Future split: Bow and Bowgun (all Proposed)

These identities follow issue #53. The aerial, acrobatic Bow is our design: the Toram
sources read do not describe jumping shots.

| | Bow | Bowgun |
|---|---|---|
| Fantasy | Aerial zoner who owns space | Mobile gunner who keeps the combo going |
| Movement | Vertical: jump, air shot, leap back | Horizontal: side dash, strafe, slide |
| Tempo | Deliberate, charged | Fast startup, short recovery |
| Range | Long, best from height or distance | Mid-long, best while repositioning |
| Damage | Burst and area over time | Sustained multi-hit strings |
| Strength | Controls where the foe can stand | Hard to pin, quick punishes |
| Weakness | Committed in the air, weak up close | Lower damage per hit, resource hungry |
| Counterplay | Rush during charge or landing | Predict the dash, block or armour through |

**Verified Toram mechanics to draw from** (sources in the references file)

| Bow | Bowgun | Both |
|---|---|---|
| Retrograde Shot: shoot while retreating (Bow only) | Twin Storm: faster movement and attacks | Parabola Cannon: arcing shot, roll while casting |
| Arrow Rain: more hits, speed and radius | Shorter charge on Power Shot and Snipe | Cross Fire: charged line shot |
| Higher status chances | Penetrator: brief invincibility when charging | Quick Loader: raises Cross Fire charge |

**Engine work a split would need (Code gap, Proposed work)**
- Arcing and angled projectiles, for air shots and Arrow Rain.
- In-skill movement beyond `lunge` and `moveInRecovery`.
- A ranged normal attack.
- Lingering traps (`area`, `echo` and `barrier` are only a base).
- A sub-weapon mapping for each (`docs/subweapon-compatibility.md`).

## AI behaviour (separate from class balance)

From `src/input/AIController.ts`.

| Code | Measured effect | Proposed |
|---|---|---|
| Two styles only: "ranged" (Mage, Marksman) and all others | Not isolated | A profile per weapon |
| Skills chosen at random, ignoring reach | Impact lands about 20% | Filter by reach and MP |
| Melee AI only walks while beyond normal-attack reach | Not isolated; long skills are unused from range | Position for the chosen skill |
| Any enemy projectile is a threat, wherever it is | Not isolated | Check distance and direction |
| Dodge holds no direction | Not isolated; it always backsteps | Choose a side |
| Never jumps to avoid anything | Marksman falls 60 to 43 against jumping bots (which also dodge better) | Jump after a reaction delay |
| Does not read wind-ups | Not isolated | React after a delay, scaled by difficulty |
| Defensive "skill" press is the U skill | Not isolated | A defence choice per weapon |
| Haste and Focus used only if they open a combo | Not isolated | Add use conditions |
| Switches Knife Combat on below 45% MP | Katana 32, or 46 without it | Weigh MP against damage |

**Per weapon (Proposed).** Halberd holds spear-tip range and punishes approaches. Sword
adapts to its sub-weapon. Two-Hand baits and punishes. Katana waits for a wind-up to parry
and spends stacks. Mage places control before casting. Bow holds height and distance and
lays traps. Bowgun strafes and confirms strings. Bow and Bowgun need separate profiles.

## Candidate follow-up issues (Proposed, for the team to order)

1. Playtest Halberd, Two-Hand and Dual Sword with people.
2. AI: reach-aware skill choice and per-weapon profiles, then re-run this audit.
3. Daggers review.
4. Halberd rework.
5. Sword class skills and animations.
6. Engine: arcing projectiles and in-skill movement.
7. Bow, then Bowgun.

## Acceptance criteria

| Criterion | Where |
|---|---|
| Identity for every class | Class reviews |
| Balance concerns | Class reviews, Across all classes |
| Missing mechanics | Class reviews |
| Sword review | Sword |
| Halberd assessment | Halberd |
| Bow/Bowgun split, distinct identities | Future split |
| AI evaluated separately | AI behaviour |
| Marksman not a benchmark | Comparisons are against the whole roster |
| Findings documented for future issues | Candidate follow-up issues |
