# Katana skill research

## Method and limits
I can't play video. I extracted the frames of the three recordings (30 fps, 521 frames) and viewed samples every 3–4 frames, denser in places. Effects hide most swings, so cut directions and footwork inside a swing are **not observable**. Names come from on-screen labels.

Clips: A = `2026-12-25_05-48-14.mp4`, B = `..05-48-49.mp4`, C = `..05-49-31.mp4`.

## Sources
- [O] Official, Lv5 tree (2022): https://en.toram.jp/information/detail/?information_id=7088
- [O2] Official balance patch 2026-04-30 (lists no Mononofu changes): https://toram.jp/information/detail/?information_id=10903
- [C] Coryn Club Mononofu tree (read only as search excerpts; direct loads failed; no per-skill links): https://coryn.club/skill.php?tree=Mononofu
- [L] Toram Lexicon, 2021, community: https://toramonlinelexicon.blogspot.com/2021/05/monofu-skill.html
- [K] Kokuya's blog, Mar 2025, community testing, author states some uncertainty: https://ameblo.jp/20-598/entry-12888447497.html
- [E] Community build blog: https://ameblo.jp/enjoyzei789/entry-12849140945.html
- [F] Forum, Mar 2022: https://toramonline.com/index.php?threads/bowtana-users.53053/
- [D] Community wiki, older: https://www.dopr.net/toramonline-wiki/skill_mononofu

Labels: **Official**, **Community**, **Observed** (footage), **Interpretation**.
Frame counts from [K] are 60 = 1 s, measured at 50% motion speed.

## Observed movement
| What | Where |
|---|---|
| Upright neutral facing target; a rod behind the hip (Interpretation: sheathed blade) | A 1.80–1.97, C 2.13–2.33 |
| Low, wide, forward-leaning crouch, held | A 1.47–1.70, C 1.20–1.75 |
| Blade extended level at hip height | A 1.07–1.17 |
| Rising and turning with blade out | C 1.80–2.07 |
| Blade extended low and diagonal, held after the big cut | C 6.67–7.07 |

Not observed: normal attacks, a clear jump attack, a counter, running, a close draw or sheathe.

## Skills seen
| Label | Clip and time | Katana skill? |
|---|---|---|
| Triple Thrust | A 0.4–1.4 | Yes |
| Kasumisetsu Getsuka | B 0.8–1.5 | Yes |
| Tenryu Ransei: Zanyu | B 1.6–2.3 | Yes, conditional follow-up |
| Shadowless Slash | B 2.4–2.8, C 4.8–5.3 | Yes |
| Divine Slash | B 2.9–3.9, C 6.1–7.1 | Yes, transformed Garyou Tensei |
| Sakura Ranman | B 5.5–6.4 | Yes, transformed Hasso Happa |
| Tenryu Ransei | C 2.4–3.4, B 7.6 | Yes |
| Meikyo Shisui | C 5.5–6.0 | Yes, buff |
| War Cry, Ad-lib, "Cloning" | A 0.0, B 4.5, C 0.0, C 4.3 | Not Mononofu; excluded |
| Unreadable (label covered) | C 1.0–1.9 | Unknown; not guessed |

## Mechanics
All are Katana skills. Elements and requirements not listed were not verified. Lv5 skills come from the Lv5 tree, which needs character level 240 [O].

### Triple Thrust
| Property | Findings |
|---|---|
| Requirements | Pulse Blade Lv5 before it [D] |
| Activation | None; targeted |
| Type / hits | Physical, Unsheathe; 3 hits [L] |
| Range / movement | 12 m; ends behind the target [L] |
| Defense | None listed. Position changes at activation, which can avoid floor hazards [K] |
| Combo | Start and middle [L] |
| Special | Boosts the next attack skill [L] |
| Animation | Motion 45f, damage from 28f [K] |

### Tenryu Ransei
| Property | Findings |
|---|---|
| Requirements | Issen, Pulse Blade, Triple Thrust, Hasso Happa at Lv5 [D] |
| Type / hits | Physical, Unsheathe; 4 hits [L] |
| MP | 300; 100 while its buff is up [L] |
| Buff | 10 s, up to 4 stacks, recasting does not refresh; stacks add power and speed [L] |
| Follow-ups | Magadachi / Zantei success gives "Zannou", resets stacks, extends buff [L]. Kasumisetsu gives "Zan'i" (shown as Zanyu) [K] |
| Defense | None listed for the base skill |
| Animation | 73 / 66 / 60 / 60f by stack [K] |

### Kasumisetsu Getsuka
| Property | Findings |
|---|---|
| Activation | None; follow-up changes if Tenryu buff is up [O] |
| MP / hits | 500 [C]; 4 split hits plus 2 follow-up [K] |
| Defense | Damage reduction while active. **Sources differ:** "slightly" [O], "greatly" [C excerpt], 90% [K, E] |
| Combo | Start and middle [C] |
| Special | Extends Tenryu buff 10–50 s by stacks; turns next Hasso Happa into Sakura Ranman [K] |
| Animation | 66f, follow-up from 46f [K] |

### Shadowless Slash
| Property | Findings |
|---|---|
| MP / range | 300, 2 (in-game units) [C] |
| Hits | 5 split hits [K]; high accuracy [O] |
| Stacks | +2 Garyou Tensei [O] |
| Movement | Can move while sheathing [O] |
| Combo | Start and middle [C] |
| Special | Window for Divine Slash |
| Animation | Motion 42f, damage from 84f, i.e. hits land after the motion [K] |

### Garyou Tensei
| Property | Findings |
|---|---|
| MP / hits | 500; 1 hit; non-Unsheathe [L] |
| Stacks | Up to 10, from Mononofu attack skills; consumed on use [L] |
| Damage | Scales with stacks; much stronger on Armor Break; very low crit [L] |
| Defense | Older sources list none. Coryn's current text adds a damage-reduction state after consuming stacks: **unresolved** |
| Combo | Start and middle [C] |
| Animation | 81f, damage from 62f [K] |

### Divine Slash (Tenjou Tenge Musou-giri)
| Property | Findings |
|---|---|
| Activation | Use Garyou Tensei during Shadowless Slash's animation [F, K] |
| Stack threshold | **Sources differ:** 10, with Garyou Lv10 [F, 2022]; 8 or more [E, newer] |
| If not met | An ordinary Garyou Tensei comes out [F] |
| Damage | Physical; full pierce, +100 crit, cannot miss, ignores Avoid; adds weapon ATK to the multiplier [K] |
| Defense | 3 s invincible (12f to 192f) [K] |
| Restrictions | Main-hand Katana only, not bow + katana [F]. [K] notes it as boss field-battle only: **unconfirmed** |
| Animation | 95f, damage from 55f [K] |
| Footage | In C, Meikyo Shisui is cast between Shadowless and Divine Slash |

### Sakura Ranman
| Property | Findings |
|---|---|
| Activation | Hasso Happa, once, after Kasumisetsu Getsuka [K, E]. Matches clip B's order |
| Hits | 3; cannot miss (can still be Avoid-guarded) [K] |
| Defense | About 1 s invincibility from the end of the hits [K] |
| Special | Restores 200 MP per hit, 600 total [K, E] |
| Animation | 50f, damage from 42f [K] |

### Meikyo Shisui
| Property | Findings |
|---|---|
| Type | Buff, 200 MP [L] |
| Effect | Large crit rate up; lower defenses and crit damage; ends on next skill [L, 2021] |
| Open point | In C, Divine Slash follows it; how the two interact is unverified |

### Related, not in the footage
| Skill | Note |
|---|---|
| Zantei Settetsu | 4 hits; negates one hit during the slash, then counters; counter can Armor Break [L]. Our `zante` is loosely this |
| Magadachi | One-hit damage-reduction parry [L] |
| Issen | 2-hit fast draw [L]. Nearest to our `iai` |
| Hasso Happa | Area draw around the user [L] |

## Candidates checked in the second pass
Source [G], Japanese community wiki: https://gamerch.com/toramonline/338282

| Skill | What it does in Toram [G] | Decision |
|---|---|---|
| Hasso Happa / Sakura Ranman | Area draw; becomes Sakura Ranman right after Kasumisetsu | Added |
| Pulse Blade | Ranged vacuum blade, weaker with distance, walk while sheathing | Added |
| Issen | Very fast 2-hit cut, second hit very likely to crit | Later. Close to Triple Thrust in role; we have no crits |
| Meikyo Shisui | Crit rate up, defenses down, ends on next skill | Later. Needs a crit system or an agreed substitute |
| Shukuchi | Passive: normal attacks close the distance | Later. Would change normal attacks |
| Gust | Dual-wield katana stance with its own attacks | Much larger feature |
| Magadachi | Single parry with damage reduction | Skip. Zantei already covers it |
