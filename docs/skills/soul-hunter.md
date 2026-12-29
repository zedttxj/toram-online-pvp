# Soul Hunter and Eternal Nightmare (Two-Hand Sword, Halberd)

Issue #85. Numbers live in `src/data/souls.ts` and the `soul_hunter_*` entries in `src/data/skills.ts`.

## 1. Research: original Toram

Read through search results; pages were not all opened in full.

| Point | What the source says | Source |
|---|---|---|
| Soul Hunter | Spending HP raises its effect, up to 10 levels; may inflict Fear; recovers MP when raised; the soul is swung as a scythe at the surroundings | [Coryn DarkPower tree](https://coryn.club/skill.php?tree=DarkPower) |
| Hits and stacks | Two hits; the second scales per stack; larger area for Two-Hand Sword and Halberd | [Forum thread](https://toramonline.com/index.php?threads/soul-hunter-damage.52294/) (old, player-reported) |
| Eternal Nightmare | Keeps consuming HP while active | [NamuWiki](https://en.namu.wiki/w/%ED%86%A0%EB%9E%8C%20%EC%98%A8%EB%9D%BC%EC%9D%B8/%EC%8A%A4%ED%82%AC/%EB%8B%A4%ED%81%AC%EC%97%90%EB%84%88%EC%A7%80%20%EC%8A%A4%ED%82%AC) |
| Other HP costs | Other Dark Power skills also pay HP | NamuWiki |

**Not established:** drain amount and interval, HP needed per stack, and whether "Death Reaper" is another name for Soul Hunter (assumed here). The Reddit recording was blocked, so the only look at the original is the one still attached to the request: a flat ring of dark, violet-edged spikes around a spinning character. Motion, timing and particles below are my interpretation.

## 2. Our PvP rules (adaptation)

### Eternal Nightmare
- 10 MP. Drains 1% max HP each second for 12 s (12% in total).
- Stops at 15% HP and never kills. Refused at or below that.
- Cast again to stop it, free. 5 s recharge after it ends.

### Souls
- 1 soul per 1% max HP **you pay**: Nightmare, the Tenacity tag, the Bloodsucker spirit cost.
- At most 3 from one payment, so one Tenacity can't fill the gauge. Maximum 10.
- Damage from the foe gives none. Healing neither adds nor removes any.
- Kept until spent; cleared each round. Shown in the HUD and as wisps, so the foe can see them.
- Every payment goes through `Match.payHp`, the only source of souls. Nothing that reacts to souls pays HP, so there is no loop.

### Soul Hunter
| | Two-Hand Sword | Halberd |
|---|---|---|
| MP | 30 | 30 |
| Startup / active / recovery (frames) | 30 / 16 / 34 | 24 / 16 / 28 |
| Inner ring / full radius | 95 / 170 | 115 / 215 |
| Damage, two hits, 0 souls | 40 + 40 = 80 | 32 + 32 = 64 |
| Bonus per soul (second hit) | 36 | 34 |
| Total at 10 souls | 440 | 404 |
| Evasion with 5+ souls (cast frames) | 20-31 | 16-25 |
| Movement | holds ground | short glide forward |

- Hits both sides. The second hit lands on frame 9 of the spin, as the ring reaches full size.
- Souls are spent on release. A windup that is broken keeps them (the MP is still lost).
- 3 MP back per soul, once, only if the ring lands.
- Fear is left out: the game has no such status.

### Why these values
- The game's HP pools are large (3200 / 3300) and its skills hit for about 40-140, so the drain has to be small. 1% a second is readable on the HP bar without being fatal.
- A full gauge costs 384 / 396 HP. A full hit deals 440 / 404, so it only just pays for itself. Missing loses the HP.
- These are starting values, not balance conclusions.

### Counterplay
Interrupt the windup before the evasion frames, jump the ring, stay outside the radius, Block it from the front (spends Guard), or wait out the gauge's owner while the drain lowers their HP. Evasion is brief, needs 5 souls and is not a free-standing move.

## 3. Animation and VFX
Body: `render/soulMotion.ts`. Effects: `render/soulView.ts`. Direction comes from the two concept sheets supplied in review.

| Phase | Cast frames (THS / Halberd) | Body | Effect |
|---|---|---|---|
| Swing | 0-17 / 0-11 | One hand circles the weapon overhead like a lasso; the off arm is free | Flame follows the recorded path of the hand and swells outward |
| Spin | 18-30 / 12-24 | One full turn, hand coming down and out | The flame is dragged into a circle around the body |
| Release | next 9 frames | Arm held out | The circle expands from a fixed centre to the damage radius |
| Impact | on the hit | | Burst on the foe's body; nothing erupts from the ground |
| Recovery | rest | Returns to guard | Arcs shorten and break into flame fragments and sparks |

- Crimson leads, violet accents, black smoke underneath. Coloured bodies are painted normally so red does not wash to pink; only glow is additive.
- **Fixed centre:** the release point is stored (`Action.origin`) and used for both drawing and hit range, so the Halberd's step forward moves the fighter, not the circle.
- Cast timing, damage, MP, souls and evasion frames are unchanged.

## 4. Testing
`npm run test:soul` covers both weapons: gain, cap, floor, cancel, healing, foe damage, interruption, evasion window, hits behind, misses outside, low HP. `npm run test:combo`, `test:defense`, `test:hitstop` and `npm run build` pass. `test:mage` has 5 barrier failures that also occur on `main` at `bd83910`. Gameplay was captured in Practice with real key presses.

## 5. Open issues
- The rig has no back view: the body thins edge-on during the spin. A real back pose needs the animation developers.
- The Halberd swing lasts only 12 frames and reads as quick.
- The Two-Hand Sword is held one-handed only for this skill's animation; it has not been checked with every appearance option.
- The AI does not use either skill.
- Not played against a live opponent; feel, sound and game speed on a real device are not judged.
- Frame cost has not been measured on a phone; the arcs are many small triangles.
- A player with a saved custom hotbar must add the two skills from the Skills screen.
- Combos using the new skills, and the Tenacity and Bloodsucker routes in live play, need more testing.
