# Toram reference footage

Three kinds, kept apart on purpose:
1. **Studied**: frames were looked at. Only these support observations.
2. **Named by issue #23**: not yet studied.
3. **Found by search**: not opened or watched. Chapter times are the uploader's own, as shown in search results or recorded in [principles.md](principles.md).

## 1. Studied recordings
The project owner supplied these as files. **They are not in the repository and have no public link**, so keep
the originals: nobody can re-check an observation without them. Frames were viewed as stills, not played back.

| Weapon | Video (file) | Timestamp | Motion | Observation | Implementation |
|---|---|---|---|---|---|
| Katana | A `2026-12-25_05-48-14.mp4` | 1.80-1.97 | Neutral | Upright, facing target, blade behind hip (interpretation: sheathed) | `katana.sheathed` |
| Katana | A | 1.47-1.70 | Stance | Low, wide, forward crouch, held | `CROUCH` in `katana.ts` |
| Katana | A | 1.07-1.17 | Attack | Blade level at hip height | Thrust keys |
| Katana | C `..05-49-31.mp4` | 6.67-7.07 | Finisher | Blade held low and diagonal after the big cut | `divine` |
| Dual Sword | A `2026-12-25_21-03-20.mp4` | 5.0-7.0 | Spinning Slash | Blades level and out, whole body turns | `spin` |
| Dual Sword | B `..21-04-55.mp4` | 2.8-3.7 | Aerial Cut | Leap with knee tucked, low landing | `leap`, `somersault` |
| Two-Hand | 1 `2026-12-25 13-50-46.mp4` | 0.53-1.17 | Lunar Slash | Springs up, somersaults, lands in a deep wide crouch | `lunar` |
| Two-Hand | 2 `..13-50-52.mp4` | 6.13-6.67 | Hammer Slam | Sweeping arc, upright hop, blow | `hammer` |
| Two-Hand | 2 | 0.0-0.67 | Sonic Blade | Leaning run, raise, vanish, thrust | `sonic` |
| Mage | B `2026-12-25_21-18-19.mp4` | 0.0-1.5 | Idle | Staff floats beside the caster | `float` pose value |
| Mage | A `2026-12-25_21-17-57.mp4` | 3.8-4.8 | Magic Cannon | Gold rings, then a large release | `CASTS.magic_cannon` |

Full tables: [Katana](../katana/skill-research.md), [Dual Sword](dual-sword.md) (also four earlier clips),
[Two-Hand](../weapons/twohand/animation-references.md), [Mage](../classes/mage/animation-references.md).

## 2. Named by issue #23
| Weapon | Link | From the issue | Status |
|---|---|---|---|
| Dual Sword | https://www.youtube.com/watch?v=Vwt9cBZLUQ8 | Attack motions and sequences | Not studied; did not come up in search |
| Dual Sword | https://www.youtube.com/watch?v=fAIDsPJkmXU | Speed and transitions | Not studied; exists (title: "Max Motion With Powerful Damage", STR AGI Dual Sword) |
| Katana | https://www.youtube.com/watch?v=-90uViOaFWQ | Single and dual Katana stances | Not studied; did not come up in search |
| Bow, Bowgun | https://www.youtube.com/watch?v=kVYoVQg18OM | Bow from about 7:46, Bowgun from about 9:08 | Not studied; exists (Bow and Bowgun hybrid build) |

## 3. Found by search, to watch
| Weapon | Video | Gameplay section per uploader |
|---|---|---|
| Katana, Knuckles, Halberd, Two-Hand, Dual Sword | [10 DPS vs. Maton Sword](https://www.youtube.com/watch?v=tCSsrlVGNpI) | 0:00 Katana, 1:48 Knuckle + Shield, 3:15 Halberd, 4:34 Two-Hand, 5:52 Dual Sword. Best first watch: one boss, every weapon |
| Bow, casting, Halberd | [Toram skill updates](https://www.youtube.com/watch?v=CAwLfLE6gAc) | 0:14 Shot, 3:01 Magic, 4:47 Martial, 5:42 Dual Sword, 6:35 Halberd |
| Halberd | [Halberd build and guild raid](https://www.youtube.com/watch?v=JCEWtYJXhr4) | 00:00 to 04:25 |
| Halberd | [Halberd solo Kuzto](https://www.youtube.com/watch?v=M12MlostjVs) | No chapters seen |
| Knuckles | [Motion Knuckle tank build](https://www.youtube.com/watch?v=PhXpW7osgHs) | 00:00 to 01:42 |
| Knuckles | [Knuckle Crusher vs Merzehal](https://www.youtube.com/watch?v=pHOG3SIrIzY) | No chapters seen |
| One-handed Sword (with dagger) | [OHS + Dagger Lv.270](https://www.youtube.com/watch?v=4urKna__OIw) | From 3:24 |
| One-handed Sword (with Magic Device) | [1H + MD gameplay](https://www.youtube.com/watch?v=8EeP5URamHE) | No chapters seen |
| Two-Hand Sword | [Two handed sword Lv.260](https://www.youtube.com/watch?v=RnDy5uaS0G8) | 00:00 to 02:56 |
| Two-Hand Sword | [2H build](https://www.youtube.com/watch?v=i0xPr1q05I0) | 0:10 to 3:29 |
| Staff with Magic Device | [Demon Mage caster Lv.305](https://www.youtube.com/watch?v=T3x98P-3SXM) | 00:23 to 05:52 |
| Bow, Bowgun | [Hybrid Lv.290](https://www.youtube.com/watch?v=6vhuSyptHrk) | Bow fights from 6:37, Bowgun from 13:14 |

Effects and camera hide much of Toram combat. Prefer clips with a close camera and effects turned down, and
record one skill at a time if you can capture your own: that answers more than any build video.

## How to add an observation
Watch the section, then add a row to table 1: weapon, video, exact time, motion, what you saw, and how it could
translate. Say when something is an interpretation. Don't copy a time from table 3 into table 1 without watching.
