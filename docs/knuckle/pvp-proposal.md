# Knuckles PvP: research and proposal

Research and proposal, written against main at `cb16915`, 30 December 2026. All five changes were then approved and
implemented; what was built, and where it differs from the text below, is in [arts.md](arts.md).

## Recommendation

Fix pressure first, add pursuit second, add ranged pressure third, and add the stance last.

| Order | Change | Problem it solves | Size | Risk |
|---|---|---|---|---|
| 1 | **Strings that hold**: Rush steps forward and its flinch lasts longer | Opponents walk out of Rush mid-string | Small (existing fields) | Low to medium |
| 2 | **Pursuit Step**: press forward after a hit to dash after the target | Recovering a target that escapes | Small (existing follow-up input) | Low |
| 3 | **Abstract Step** (from Abstract Arms): one dodge that does not cancel the skill | Staying on offence while avoiding | Medium | Medium |
| 4 | **Chariot**: short charged beam | Opponents who keep away | Medium (charge system exists) | Medium |
| 5 | **Asura stance** | Class identity | Large | High |

Build 1 and 2, play them, then decide on the rest. All numbers below are starting points to test, not tuned values.

## 1. Where Knuckles struggles today

Measured with scripts that run our own match rules. **The opponents are bots, not people**, so read these as
direction, not as balance.

**Rush against an adjacent Katana** (6 hits). The target is free on frame 24; the last hit comes on frame 39.

| Target does | Rush today | With a forward step | With a 28-frame flinch (now 16) |
|---|---|---|---|
| Stands | 6 hits, 132 | 6 hits, 132 | 6 hits, 132 |
| Walks away when free | 4 hits, 88 | 5 hits, 110 | 6 hits, 132 |
| Dodges away when free | 3 hits, 66 | 4 hits, 88 | 5 hits, 110 |

Triple Kick also loses its last hit to a target that walks or dodges. Floating Kick keeps both.

The cause: a flinch gives the target **5 seconds of flinch immunity**, so only the first hit of a string holds them.

**AI matches**, 200 per opponent against each of the 7 other classes:

| Opponent behaviour | Time within auto-attack reach | Average win rate |
|---|---|---|
| Normal game AI | 75% | 30% |
| Test bot that gives ground and dodges out | 41% | 14% |

- Against the normal AI, reach is not the main problem. Knuckles loses the trade.
- Against an opponent that keeps away, reach is a clear problem.
- Sword with Dual Sword beats it almost every time (0 to 2%) in both. Mobility will not fix that matchup.
- The current Knuckles numbers are placeholders I set when adding the class, so part of this weakness is mine.

**What moved the results** (one change at a time, temporary, in the test script only):

| Trial change | Normal AI, win % (from 30) | Keep-away bot, win % (from 14) |
|---|---|---|
| Walk speed 5.0 to 5.8 | 35 | 19 |
| Slide reach 360 to 520 | 30 | 14 |
| Slide costs no MP | 51 | 33 |
| Slide invulnerable on frames 5 to 16 | 47 | 27 |
| Sonic Wave reach 300 to 900, faster (stand-in for a ranged tool) | 46 | 26 |
| Auto range 95 to 120 | 47 | not run |
| Auto damage +35% | 63 | not run |
| Max HP +15% (stand-in for damage reduction) | 66 | not run |

Takeaways: a longer Slide does nothing, because 360 already covers most of a 944-wide arena. What matters is
how often Knuckles can Slide and whether it survives the trip.

## 2. Toram mechanics

Confidence: **Official** is Toram's own page. **Wiki** is a community source. **Unknown** was not found.

### Asura Aura (阿修羅オーラ)

| Property | What the sources say | Confidence |
|---|---|---|
| Type | Toggle, knuckle only, 0 MP, needs Rush Lv5 | Wiki |
| Offence | Attack up. 1.3x was cut to 1.1x in April 2025, keeping 1.3x for Martial, Crusher, Dagger, Assassin and Dark Power skills. +75 critical rate at Lv10 | Official; crit is Wiki |
| Extra attacks | Normal attacks within 2 to 3 m start phantom-arm follow-ups that continue until you leave range or use a skill | Wiki |
| Defence | Damage reduction that scales with remaining MP and spends MP. The cap has changed: 95% to 50% (April 2025, official), and a current wiki lists 75% after June 2025 | Official, then Wiki |
| Invincibility | **About 1 second, on activation only.** Invincibility on release was removed in April 2024 | Wiki |
| Costs | Normal attacks stop restoring MP. Skills outside Martial and Crusher cost 100 more MP | Official and Wiki |
| Limit | Stacks build as MP is spent. At about 20 you take recoil, at about 40 you die. After release, stacks turn into follow-up hits; re-activating clears them | Wiki; one source says 21 |

Sources: [official 2022 release notes](https://en.toram.jp/information/detail/?information_id=7088),
[official April 2025 adjustment](https://en.toram.jp/information/detail/?information_id=9943),
[Gamerch Martial skills](https://gamerch.com/toramonline/338280),
[player test notes](https://ameblo.jp/12alex345/entry-12747712093.html) (the author calls them unverified).

### Chariot (チャリオット)

| Property | What the sources say | Confidence |
|---|---|---|
| Access | All weapons; needs Smash, Bash, Shell Break and Heavy Smash at Lv5 | Wiki |
| Cost and range | 500 MP, 12 m | Wiki |
| Charge | With knuckles: 10 s at Lv1 down to instant at Lv10. Other weapons: 1 s at Lv10 | Wiki |
| Shape | A line; with knuckles it hits an area | Wiki |
| Damage | Scales with ATK and AGI; knuckles add +250 power | Wiki |
| Fear | Chance to inflict, +50% with knuckles. While afraid, each action may be cancelled | Wiki |
| Interrupting the charge, invincibility | Not stated | Unknown |

Sources: [NamuWiki](https://en.namu.wiki/w/%ED%86%A0%EB%9E%8C%20%EC%98%A8%EB%9D%BC%EC%9D%B8/%EC%8A%A4%ED%82%AC/%EB%A7%88%EC%85%9C%20%EC%8A%A4%ED%82%AC),
[dopr wiki](https://www.dopr.net/toramonline-wiki/skill_marshall),
[Coryn Club](https://jp.coryn.club/skill.php?tree=Martial).

### Abstract Arms (心像千手)

| Property | What the sources say | Confidence |
|---|---|---|
| Type | Passive, knuckle only | Wiki |
| Activation | You may use **manual Avoid during certain Martial skills** | Official |
| Effect on the attack | Avoiding leaves a clone that carries on the skill, so you move and the attack continues | Wiki |
| Limits | A cooldown, shrinking with level to near zero at Lv10; 10 s longer with a sub knuckle. Not usable with some special-action skills | Official and Wiki |
| Avoid itself | Manual step of about 2 m in a chosen direction, from a limited count that refills; repeated use slows the refill | Wiki |
| Invincibility frames of Avoid | Not found | Unknown |
| Behaviour with Chariot or Asura Aura | Chariot is a Martial skill, but no source confirms either pairing | Unknown |

Sources: [official 2022 release notes](https://en.toram.jp/information/detail/?information_id=7088),
[Gamerch](https://gamerch.com/toramonline/338280),
[build guide](https://ameblo.jp/20240402/entry-12863102344.html),
[Avoid rules](https://gamerch.com/toramonline/355515),
[Avoid distance](https://ameblo.jp/12alex345/entry-12708752067.html).

**PvE is not PvP.** Toram's Avoid answers telegraphed boss areas. Copied directly, near-zero cooldown evasion
during attacks would leave a human opponent no opening.

### Related movement skills

| Skill | Behaviour | Note |
|---|---|---|
| Slide | Fast move to near the target; next skill more accurate; almost no motion | Already in our kit |
| Flash Blink | Sends an afterimage to attack; hit count grows with Avoid count; boosts the next close skill | A possible later ranged-to-melee link |
| Sonic Wave | Ranged impulse, chance to Tumble | Already in our kit |
| Energy Control | Nullifies damage while active | Already in our kit, as a parry |

### Footage

I could not play video, so **none of these have been watched** and nothing above comes from them:
[Asura Aura auto build](https://www.youtube.com/watch?v=dMVXgkzEwmA),
[Asura Aura facts](https://www.youtube.com/watch?v=vIaIrkvuWOE),
[Asura tank build](https://www.youtube.com/watch?v=Irv_p3TLJyo),
[knuckle motion tank with tier 5 skills](https://www.youtube.com/watch?v=gFaBbgAyBKw).
A short recording from you of Abstract Arms in use would settle its timing.

## 3. RigMuse movement references

Only titles, descriptions and numbers were read. No clip was watched or downloaded. Travel is in the clip's own units.

| Clip | Length | Travel | Use it for |
|---|---|---|---|
| Dodge Forward | 0.52 s | 366 | Pursuit Step: low lean, one leg extended |
| Charge Dash | 0.55 s | 422 | Slide and Pursuit Step drive |
| Charge Dash Forward | 0.55 s | 422 | Low dash with arms bent, ready to strike |
| Dash Sting Strike | 1.20 s | 405 | Dash that ends in a strike with a wide base |
| Forward Lunge Attack | 2.15 s | 114 | Rush's forward step |
| Forward Kick Lunge | 2.70 s | 219 | A kick that carries forward |
| Charge Attack | 1.87 s | 366 | Chariot release into a lunge |
| Dodge Backward | 1.70 s | 101 | Abstract Step retreat |

## 4. Proposed skills

### A. Strings that hold (do first)
- Rush steps forward before its second half, and its flinch rises from 16 to about 24 frames. Only 28 was tested; treat it as the upper bound.
- Alternative: one landed flinch holds the rest of that same cast. Cleaner, but it is a shared rule and would change other classes.
- **Counterplay:** dodge or parry the first hit; block; Rush still cannot turn around.

### B. Pursuit Step
- After a skill **hits**, press forward within 20 frames: dash about 180 px toward the target, 12 frames, no damage.
- 6 MP, once per 4 s, no invulnerability, stops in front of the target.
- Uses the same follow-up input as Spinning Slash into Aerial Cut.
- **Counterplay:** it needs a hit first; it can be struck out of the dash; dodging past it turns the chase around.
- Companion change to test: Slide at 0 MP with a short cooldown (about 2.5 s), rather than invulnerability.

### C. Abstract Step (from Abstract Arms)
- During Rush, Triple Kick or Floating Kick, **after the first hit lands**, Dodge moves the body and a ghost finishes the string.
- Costs one evasion charge, at most once per 8 s. The ghost deals 60% damage, from where it was left.
- Normal dodge invulnerability (frames 6 to 19) applies to the body.
- **Counterplay:** bait it, then punish the empty charge; the ghost does not follow; step out of the ghost's reach.
- **Watch:** an invulnerable attacker cannot be countered by a parry under our rules, so this also beats Zantei's counter.

### D. Chariot
- Charge 45 frames (tap) to 90 frames (full), walking at 30%. Range 420 to 600 px; the arena is 944 wide.
- Damage 70 to 130, 24 MP, 6 s cooldown.
- **Any clean hit breaks the charge** and the MP is lost. This needs its own rule: our charged skills keep their charge after the first level.
- **Fear**, full charge only: the target's next attack within 90 frames starts 12 frames slower. Fixed, not random. 20 s immunity, like other control.
- **Counterplay:** rush the charge; dodge; block; parry, which sends the projectile back.

### E. Asura stance
- Toggle, 30 MP, 8 s duration, 20 s cooldown after it ends. Eternal Nightmare already gives us a toggle to build on.
- Activation: invulnerable for about 20 frames after a 6-frame start. Cannot be used while stunned or tumbling, so it is not an escape.
- While on: damage +10%, 20% damage reduction paid with 3 MP per hit taken, auto attacks gain one phantom-arm hit and restore no MP.
- Strain: each skill adds 1. At 4 and above, each skill costs 3% of max HP. At 6 the stance ends.
- On exit, each strain becomes a small phantom hit on your next landed strike, up to 4.
- **Counterplay:** keep away for 8 seconds; hit to drain MP and the reduction; punish the cooldown.

## 5. Rules that stop the three combining unfairly

1. Abstract Step never works during a Chariot charge or during Asura activation.
2. Asura does not shorten any cooldown or refill evasion charges.
3. Chariot's Fear cannot be applied while Asura is on.
4. Strain counts Chariot twice.
5. Invulnerability from any two of these never overlaps back to back: 60 frames of lockout between them.
6. Ghost and phantom hits cannot flinch, tumble, break posture, or restore MP.

## 6. Interactions with existing systems

| System | Effect on these ideas |
|---|---|
| Flinch 5 s, tumble 10 s, stun 30 s immunity | Limits lock loops. It is also why strings leak today |
| Dodge (up to 3 charges) | Main answer to Chariot and Pursuit Step |
| Deflect (Zantei, Energy Control) | Beats Pursuit follow-ups and reflects Chariot; invulnerable attackers avoid the counter |
| Block (Two-Handed Sword) | Armor-breaking hits drain guard twice as fast, so Shell Break stays the opener |
| Auto-guard (Sword, Halberd) | Reduces phantom-arm value; no change needed |
| Barrier (Mage) | Chariot should be soaked like any projectile |
| Super armor | A small amount on Slide is an option if it keeps getting stopped |
| Posture | Ghost hits must not add posture, or one cast could force a knockdown |

| Opponent | What to watch |
|---|---|
| Mage, Marksman, Bowgun | Chariot and Pursuit Step matter most; Fear on a slow cast must stay small |
| Katana | Parry is the check on all of this; test Abstract Step against Zantei first |
| Sword with Dual Sword | Loses badly today; needs its own damage and survival review |
| Two-Handed Sword, Halberd | Slow swings; Abstract Step could make them unable to land a hit |

## 7. How to judge it

- A target that walks away should not escape a landed Rush.
- Knuckles should get back in reach within about 2 seconds of being pushed out.
- Every new tool needs a named answer that works in play.
- No matchup should move past about 65% either way after human testing.

## Questions to settle

1. Should Chariot be Knuckles-only? In Toram any weapon can learn it.
2. Is a shared rule change for strings acceptable, or only changes to Knuckles?
3. Should the sword matchup be handled here or as its own task?
