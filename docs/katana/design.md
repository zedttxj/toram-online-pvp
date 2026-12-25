# Katana design (approved and implemented)

## What is wrong today
| Finding | Where |
|---|---|
| Zante holds a guard pose through its own attack frames, so its slash has no swing; a parry has no counter animation | `render/animation.ts` `attackTarget` |
| Triple Thrust repeats one shared thrust pose three times | `render/styles.ts` `swings` |
| A scabbard is drawn but the blade never goes into it | `render/rig.ts` (sheathing only runs for dual wield) |
| Only 3 class skills, none rewarding sequencing | `core/loadout.ts`, `data/skills.ts` |
| Dodge cannot cancel a skill | `core/Match.ts` `consumeBuffer` |

## Roster
| Skill | Verdict | Why |
|---|---|---|
| Zante | Keep numbers, new animation | The parry is the class identity |
| Triple Thrust | Keep numbers, new animation | Already matches Toram's blink-behind thrust |
| Iai Flash | Keep numbers, real sheathe, draw, resheathe | Our long-range single cut |
| Tenryu Ransei | New | Quick pressure that ramps |
| Kasumisetsu Getsuka | New | Trade through attacks; cash in Ransei stacks |
| Shadowless Slash | New | Delayed hits, builds stacks, repositions |
| Garyou Tensei → Divine Slash | New (one button) | Stack finisher with a timing reward |
| Shadow Step | Remove for Katana only | Duplicates Triple Thrust; also frees a hotbar slot |

The hotbar holds 10. Adding four skills without removing one would silently drop Focus Stance.

Deferred: Hasso Happa → Sakura Ranman (second wave), Meikyo Shisui (we have no crit system), normal-attack changes beyond animation.

## Numbers (frames at 60/s; starting values, untested)
| Skill | Startup / active / recovery | Hits | Damage | MP | Movement | Combo role |
|---|---|---|---|---|---|---|
| Zante | 31 / 5 / 22 | 1 + counter | 70, counter 180 | 18 | None | Opener |
| Triple Thrust | 26 / 18 / 30 | 3 | 38 each | 30 | Blink behind | Opener, middle |
| Iai Flash | 16 / 4 / 28 | 1 | 140 | 32 | Lunge (visual) | Finisher |
| Tenryu Ransei | 12 / 20 / 18 | 4 | 14 each, +25% per stack (max 4) | 24, 10 while buffed | Short steps | Opener, middle |
| Kasumisetsu | 14 / 30 / 22 | 4 (+1) | 22 each; follow-up 40 + 15 per stack | 34 | Short advance | Middle |
| Shadowless | 14 / 30 / 26 | 5, delayed | 20 each | 30 | Can step while sheathing | Opener, middle |
| Garyou Tensei | 30 / 6 / 30 | 1 | 60 + 28 per stack; +40 on Armor Break | 38 | Step in | Finisher |
| Divine Slash | 20 / 8 / 36 | 1 | 260 | 38 | Held low finish | Finisher |

Multi-hit skills need low per-hit posture (about 4–6) and knockback (1), because the engine applies both on every hit.

## Special rules, and how they differ from Toram
| Rule | Ours | Toram | Tradeoff |
|---|---|---|---|
| Stacks | Max 5; Shadowless +2, other Katana skills +1, once per use | Max 10 | Rounds are short |
| Divine Slash | Press Garyou during Shadowless with 4+ stacks; consumes all. Otherwise the press does nothing extra and Garyou can be pressed afterwards | 8 or 10 stacks; otherwise normal Garyou | Avoids wasting stacks by mistiming |
| Divine defense | I-frames from frame 8 to the end; shield can still block | 3 s invincible, cannot miss | Full version is too strong in 1v1 |
| Ransei buff | 10 s, not refreshed by recast | Same | None |
| Zan'i follow-up | Kasumisetsu with buff: extra hit, spends stacks, buff becomes 10 s + 3 s per stack | 10–50 s | Shorter |
| Kasumisetsu defense | 40% reduction while active | Slight to 90% | Still punishable |

## Animation identity
Shared base: stillness, very fast cut, upright back, held finish, blade returned to the scabbard after 2 s calm.

| Skill | Movement (our choreography unless marked) |
|---|---|
| Ready | Sheathed, hand near grip, low guard (upright neutral is observed) |
| Normal attacks | Diagonal cut, rising cut, drawn from the ready |
| Zante | Guard; on parry, immediate return cut; else one committed cut |
| Triple Thrust | High, middle, low thrusts; low crouch finish (crouch observed) |
| Iai Flash | Deep crouch, draw, long extension, slow resheathe |
| Tenryu Ransei | Four different cut directions, alternating lead foot |
| Kasumisetsu | Advancing series; the follow-up is a full turn |
| Shadowless | One draw faster than the eye, hits appear during a slow resheathe |
| Garyou / Divine | Long overhead load; Divine adds a held low diagonal finish (observed) |

## Architecture changes
- `types.ts`, `skills.ts`: optional per-hit frames, damage-reduction window, i-frame window, follow-up rule.
- `Fighter.ts`, `Match.ts`: stacks and Ransei buff; accept the Garyou press while Shadowless is running.
- `loadout.ts`: Katana pool without Shadow Step.
- New `render/katana.ts` (modelled on `dualSword.ts`); Katana sheathing in `rig.ts`.
- `data/fx.ts`, `Hud.ts` (stack display), `AIController.ts`, skill descriptions.

Trails and effects already come from events and poses, so extra visual arcs add no damage.

## Decisions
- Roster approved, Shadow Step removed for Katana.
- Shadowless Slash replaces Iai Flash.
- Dodge does not cancel skill recovery (maybe later). Dodging during normal attacks is unchanged.
- Zante becomes Zantei Settetsu, and its counter inflicts Armor Break.

## As built, where it differs from the tables above
| Item | Built |
|---|---|
| Zantei | 12 / 20 / 26, four slashes of 18 (was one of 70). Nullifies one melee hit on f0-32, then a separate 180 counter at f8, invulnerable, 5 s Armor Break. Projectiles are still reflected, once |
| Triple Thrust | Knockback 6 to 1. The third hit missed a standing target before, so it now does up to 114 instead of 76 at that spacing |
| Kasumisetsu | Super armor: 40% less damage and no interruption through the active frames |
| Divine Slash | A press during Shadowless is remembered and fires after the fifth cut, so those hits are not lost |
| Hotbar order | Zantei, Shadowless, Triple Thrust, Tenryu, Kasumisetsu, Garyou, then sub and support skills |
| AI | Uses the new skills; holds Garyou below 3 stacks |

## Second pass: more skills and whole-body motion
| Item | Built |
|---|---|
| Hasso Happa | 18 / 4 / 30, 75 damage, hits in front and behind, walk while sheathing |
| Sakura Ranman | Hasso Happa as the next skill after Kasumisetsu: 3 x 45, hits all around, 6 MP back per hit, brief i-frames after the last hit |
| Pulse Blade | 16 / 2 / 24, 65 damage wave that fades to 45% over 600 px |
| Kasumisetsu | Hits spread from f0/5/10/15 to f0/10/20/30 (active 30 to 44, recovery 22 to 20) so each swing reads; carries up to 130 px forward |
| Tenryu | Carries up to 45 px forward |

Forward movement never passes the foe. Damage, MP and frames are untested for balance.

**Turning.** `skeleton.ts` now turns the joints about the spine instead of squashing the finished drawing.
`rig.ts` swaps the near and far limbs, shows the back and passes the weapon behind the body.
This also changes Dual Sword and dagger spins.

**Whole-body poses.** `render/katana.ts` describes hips, depth, feet, chest and turn. Leg joints are solved from those,
and each change travels from the feet up to the blade. The choreography is ours; effects hide most of it in the footage.
