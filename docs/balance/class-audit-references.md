# Class audit: mechanics and animation references (issue #53)

Supports [class-audit.md](class-audit.md). Collected for the future Halberd, Bow and Bowgun work.

## How far to trust each entry

| Mark | Meaning |
|---|---|
| **Toram, text** | A written source about Toram that was read. Covers mechanics, sometimes a phrase about the motion |
| **Toram, video** | A video found by title. **Not watched.** No observation here comes from it |
| **Real world** | A real weapon or technique. Not Toram. A possible motion guide only |
| **Our design** | This project's proposal. No source |

No video was watched and no motion was observed for this document. Japanese and English
wiki pages are community-maintained and may be out of date. The Wikiwiki shot page says itself that its data is old.
English skill names for the Japanese pages are our matching.

## Halberd

### Toram, text

| Skill | What the sources say about the motion or behaviour | Source |
|---|---|---|
| Flash Stab | A quick, sharp single thrust, with a motion speed boost | [Lexicon], [Gamerch H] |
| Strike Stab | A quickly launched spear thrust; three hits | [Lexicon], [Gamerch H] |
| Dragon Tail | Whirls the halberd to sweep enemies around the user | [Lexicon], [Gamerch H] |
| Dragon Tooth | Leaps at the target, then returns to where the skill was used | [Lexicon], [Gamerch H] |
| Dive Impact | Thrusts into the ground; a large blast follows after a delay; invulnerable on activation | [Lexicon], [Gamerch H] |
| Cannon Spear | Throws the halberd along a line | [Lexicon], [Gamerch H] |
| Buster Lance | Throws the spear; weaker with distance | [Lexicon], [Gamerch H] |
| Punish Ray | Holds the halberd like a staff and casts | [Lexicon], [Gamerch H] |
| Deadly Spear | Slow to activate, then a precise thrust | [Lexicon], [Gamerch H] |
| Dragon Charge | Charges, then dashes when full or when the user moves | [Gamerch H] |

The Japanese page lists newer high-tier skills (for example Blitz Spike and Lightning Hail)
that the two English pages do not. The candidates in the audit are not the whole tree.

### Toram, video (to review)

| Video title | Use it for |
|---|---|
| [Toram Online - Halberd (Dragon Tail)](https://www.youtube.com/watch?v=oG6DpM-dUIs) | Spin timing and footwork |
| [Halberd Dragon Tooth Build (Sub dagger)](https://www.youtube.com/watch?v=gT_NVRGoyI0) | Leap and return |
| [Halberd Skills Lv. 4 (NEW)](https://www.youtube.com/watch?v=aeqgIF4TB6c) | Several skills side by side |
| [Toram: skill updates](https://www.youtube.com/watch?v=CAwLfLE6gAc), Halberd at 6:35 | Already listed in `docs/animation-research/` |

### Real world

| Reference | Useful point |
|---|---|
| [Naginata](https://en.wikipedia.org/wiki/Naginata) | Used to batter, stab or hook; often spun and turned for a wide radius; shaft and butt cap both attack and defend |
| [Hassō-no-kamae](https://en.wikipedia.org/wiki/Hass%C5%8D-no-kamae) | A stance used in some naginata forms: left foot forward, weapon upright by the right shoulder |

### Our design

| Move | Idea |
|---|---|
| Ready | Upright guard, butt low, head of the weapon above the shoulder |
| Normal attack | Long thrust with a visible draw-back; a butt-end jab when the foe is inside reach |
| Spin | Weight drops, one full turn, the trail drawn separately from the hit |

## Bow: movement and aerial attacks

**None of the Toram sources read mentions jumping shots.** The aerial, acrobatic Bow in
issue #53 is our design.

### Toram, text

| Mechanic | What the sources say | Source |
|---|---|---|
| Retrograde Shot (Bow only) | Shoots while retreating; holding forward fires without the step back | [Gamerch S] |
| Parabola Cannon (Bow and Bowgun) | Holding a move key while casting makes the user roll (update of 2025-08-28) | [Gamerch S] |
| Arrow Rain | With a bow: more hits, faster, wider | [Coryn Shot], [Wikiwiki S] |

### Toram, video (to review)

| Video title | Use it for |
|---|---|
| [MachineGun Retrograde Bow Build](https://www.youtube.com/watch?v=Ed8ffSIZodg) | The backward step and shot |
| [Shot Skills Tier 5](https://www.youtube.com/watch?v=I6R6pswigdw) | Newer shot motions |
| [Bow Build 2021](https://www.youtube.com/watch?v=Sk9dsapM-3k) | Stance, draw and release rhythm |

### Real world

| Reference | Useful point |
|---|---|
| [Parthian shot](https://en.wikipedia.org/wiki/Parthian_shot) | A retreating rider turns the body backward to shoot: a model for shooting while moving away |
| [Lars Andersen](https://en.wikipedia.org/wiki/Lars_Andersen_(archer)) | His 2015 video shows shooting while moving and jumping. Many of its historical claims are disputed, so use it for body movement only |

### Our design

| Move | Idea |
|---|---|
| Jump shot | Draw on the way up, release at the top, land into recovery |
| Leap back | Backward somersault, shot released facing the foe |
| Arrow Rain | Aim high, release, hold the bow up while the area fills |

## Bowgun: shooting and reloading

**No Toram source read describes a reload animation.**

### Toram, text

| Mechanic | What the sources say | Source |
|---|---|---|
| Twin Storm | Raises movement speed, attack speed, MP recovery from attacks and normal attacks. Since 2025-08-28 it no longer causes the out-of-bolts state | [Ameblo B] |
| Penetrator | A charged shot. A bowgun gets 1.5 s of invincibility on starting or resuming the charge; with Avoid the user can move while charging | [Gamerch S] |
| Power Shot, Snipe | Shorter charge with a bowgun | [Coryn Shot], [Gamerch S] |
| Cross Fire, Quick Loader | A charged line shot; Quick Loader raises its charge stage | [Coryn Shot], [Ameblo B] |

[Coryn Shot] still says Twin Storm can run out of bolts. The newer Japanese page says this
changed, so check in game before designing around ammunition.

### Toram, video (to review)

| Video title | Use it for |
|---|---|
| [Vanquisher and Twin Storm review](https://www.youtube.com/watch?v=D44YfyP85G0) | Two-bowgun stance and firing rhythm |
| [T5 Shot Skill For Bowgun Review](https://www.youtube.com/watch?v=31tWNlPRVwQ) | Newer bowgun motions |
| [Quick Loader](https://www.youtube.com/watch?v=6AdJxpuUat4) | Whether it has a visible loading motion |
| [Magic Gunner, Cross Fire](https://www.youtube.com/watch?v=bEH7k0HmHjo) | Charge and release pose |

### Real world

| Reference | Motion |
|---|---|
| [Cocking a crossbow by hand](https://www.bowhunter-ed.com/iowa/studyGuide/Cocking-the-Crossbow/30101302_9420/) | Foot in the stirrup, bend over, pull the string back to the latch, then seat a bolt. Slow and exposed |
| [Repeating crossbow](https://en.wikipedia.org/wiki/Repeating_crossbow) | One lever pushed and pulled while the weapon is braced at the hip; fast, with less power and aim |

### Our design

| Move | Idea |
|---|---|
| Shot | Short recoil, weapon stays level, feet keep moving |
| Quick reload | A lever pump folded into a sidestep, for combo tempo |
| Heavy reload | The stirrup crouch, reserved for one charged shot as its opening to punish |
| Side dash | Low slide, shot fired on the way out |

## Still missing

Recordings like the three supplied for Katana would settle these. Useful clips:

| Weapon | Clips wanted |
|---|---|
| Halberd | Standing and walking; normal attacks; Dragon Tail; Dragon Tooth; Dive Impact |
| Bow | Draw and release; Retrograde Shot; Arrow Rain; anything airborne |
| Bowgun | Normal fire; any loading motion; Twin Storm; Cross Fire charge |

A plain camera angle, effects turned down if possible, and a training target make motion
much easier to read.

[Lexicon]: https://toramonlinelexicon.blogspot.com/2021/05/halberd-skill-tree.html
[Gamerch H]: https://gamerch.com/toramonline/338281
[Gamerch S]: https://gamerch.com/toramonline/338278
[Coryn Shot]: https://coryn.club/skill.php?tree=Shot
[Wikiwiki S]: https://wikiwiki.jp/trm/%E3%82%B7%E3%83%A5%E3%83%BC%E3%83%88%E3%82%B9%E3%82%AD%E3%83%AB
[Ameblo B]: https://ameblo.jp/20240402/entry-12849823896.html
