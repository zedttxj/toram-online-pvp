# Bowgun research checkpoint (#83)

Status: **approved and implemented in part** (see the last section). Toram facts and our PvP proposals are kept apart.

## Sources
- **[C]** [Coryn Shot tree](https://coryn.club/skill.php?tree=Shot). Stored copies differ; the newer one adds Cross Fire invincibility and Vanquisher's Overheat use.
- **[L]** [Toram Lexicon, June 2020](https://toramonlinelexicon.blogspot.com/2020/06/shot-skill-tree.html): old, but the only charge timings found.
- **[O25]** [Official, Aug 2025](https://en.toram.jp/information/detail/?information_id=10261) · **[O26]** [Official, Apr 2026](https://en.toram.jp/information/detail/?information_id=10903) · **[H]** [Official, Multiple Hunt](https://pt.toram.jp/information/detail/?information_id=8173)

## Cross Fire
| Topic | Finding |
|---|---|
| First cast | A buff, no attack. 400 MP [C][L] |
| Charging | Builds over time from 0: 1s, then 2s, 5s, 10s, 17s for levels 1–5 [L] |
| Release | Cast again, 0 MP [L]. Range 12m, straight line [C] |
| Ends | On release, or when hit with no charges [L] |
| Protection | 1.5s invincibility when charging starts or resumes; removed by using a skill [C]. Some ailments affect charging [C] |
| Damage | Main hit scales with charges; extra hits per charge and under further conditions [C][L]. Bowgun: stronger, penetrating extra bolts [C] |
| Quick Loader | Starts Cross Fire and adds 1 charge; Bowgun gains one stack fewer [C]. Recast now refunds half its MP [O26] |
| Combo | Start and middle [C]. Both the buff cast's and release's combo tags count [L][C] |

**Open:** maximum charge per skill level beyond [L], and whether timings have changed.

## Vanquisher
- 1200 MP (600 sub Katana), range 8m, small-area blow; power splits between targets [C].
- **Ignite:** removed on use; guarantees the hit and stops the split [C]. Kairiki Ranshin inflicts Ignite.
- **Overheat:** 5 Twin Storm stacks are consumed for more power and MP back; closer range weakens enemy Guard and Evasion [O25].

## Twin Storm
Lasts until removed. Normal attacks build Overheat, raising normal, Shot and Hunter damage; too much lowers stability. Freeze or Stun ends it [O25]. No combo use [C].

## Other skills
| Skill | Activation and behavior | MP | Combo |
|---|---|---|---|
| Piercing Shot | **Accumulates charges** (faster since April 2026) [O26]. Release rules not verified | unverified | unverified |
| Multiple Hunt | Version set by sub-weapon [H]: Dagger strike then shot, halves next MP; Shield guard-fire; other: armor break | 200 [C] | start, middle |
| Parabola Cannon | Straight shot, faster when farther; leaves a trap; roll while placing [O25] | 400 [C] | start, middle |
| Decoy Shot | Clone makes normal attacks [C] | 400 | start, middle |

No cooldowns are listed for any of these.

## What our earlier builds got wrong
| Build behavior | Should be |
|---|---|
| Cross Fire fires five bolts at once | Buff, visible charge, second press releases |
| Vanquisher is one large bolt; no Overheat | Twin Storm first, then stacks spent |
| Piercing Shot is instant | Charged (details to verify) |
| Twin Storm missing | Core of Bowgun's loop |
| Skills share one bolt and poses | A pose and effect per skill |

## Proposed PvP values (not Toram facts)
- **Cross Fire:** charges at 0.5, 1, 2, 3.5, 5s. Buff 16 MP. Charge kept through movement and other skills; lost on a hit at 0 charges. Invincibility cut to 0.25s.
- **Vanquisher:** long wind-up, punishable; 5 Overheat adds power and MP.
- **Combos:** release is a second press of the same slot or combo entry; both tags apply.
- **Damage:** follow the game's existing formula and `docs/animation/hit-stop.md`.

## Animation and VFX direction
All original art. Teal for Bowgun energy, amber for heat.

| Skill | Animation | Effects |
|---|---|---|
| Cross Fire | Load, brace, stance sinks per charge, shoulder and release | One angular sigil added per charge; release fires crossed beams from them |
| Vanquisher | Lock both bowguns together, deep wide stance, hold, violent slide back | Heat drawn into the muzzle, narrow dense lance, directional shock cone, debris |
| Twin Storm | Draw second bowgun, alternate-arm fire | Vents and muzzle color heat from teal to amber |
| Piercing Shot | Low forward lean held while charging | Tight spiral drill and thin wake |
| Multiple Hunt | Separate Dagger, Shield and Arrow motions | Afterimage cut; shield-rim pulses; splitting seeker |
| Parabola Cannon | Fire then roll | Fast slug, ground emitter, delayed column |

## References and gaps
Timestamps: Cross Fire release, `bow-cross-fire.mp4` 11.7–18.6s (**Bow, VFX only**); Twin Storm, `twin-storm.mp4` 0–15s (version unknown). **No confirmed footage** of Bowgun Cross Fire charging or a Vanquisher cast.

## Implementation order, after approval
1. Twin Storm and Overheat. 2. Vanquisher. 3. Cross Fire charging and Quick Loader. 4. Piercing Shot. 5. Multiple Hunt, Parabola Cannon. Each step ends with tests and a gameplay capture.

## Implemented
| Skill | Behavior in our game |
|---|---|
| Cross Fire | First use charges (0.5, 1, 2, 3.5, 5s); second use fires 1 + level piercing bolts. Lost if hit before level 1 |
| Quick Loader | Starts Cross Fire and adds one level |
| Piercing Shot | Same press-again model with 3 levels. **Our assumption; Toram's release rule is unverified** |
| Twin Storm | On/off stance; each normal attack adds 1 Overheat (max 10). +5% normal and +3% Shot damage per stack. A long stun ends it |
| Vanquisher | Longer wind-up; spends 5 Overheat for +90 damage and 20 MP, or Kairiki Ranshin for +70 |
| Multiple Hunt, Parabola Cannon, Kairiki Ranshin, Shield Cannon | As in the earlier increment |

Visuals: one angular sigil per charge, Overheat bar, amber lance and shock cone for Vanquisher, braced stance.

**Not done:** Decoy Shot, second bowgun model, separate Multiple Hunt motions, Parabola roll and Silence, sound, gameplay capture. The AI does not charge deliberately or use Twin Storm or Cross Fire.

## Animation: weight and grip
`src/render/bowgun.ts`; studied against `bow.ts`, `bow-animation-and-vfx-research.md` and RigMuse stills.

| Taken from the Bow | Changed for the Bowgun |
|---|---|
| Parts move from the ground up | Legs lead by more frames on heavier skills |
| Five phases, head recovers last | Longer drop and bounce of the muzzle after a shot |
| A held aim stays alive | Charge sinks the stance per level with breath and tremor |

- The off hand is locked 11 px behind the main hand. It releases for throws, the raised shield, the dagger cut and reloading.
- Normal shots have their own brace, hip kick and settle.
- Mechanics, hit frames and effects are unchanged.

![Animation](images/bowgun-animation.gif)
![Before and after](images/bowgun-vanquisher-before-after.png)

Images are the real Animator and skeleton drawn as stick figures. In-game appearance is not yet verified.

## Effects and lighting pass
- Round discs and rings are replaced by ragged bursts and thrown two-colour particles.
- Bowgun skills now use the Bow's lighting (`render/lighting/bowLight.ts`): floor pools under shots and two-sided rim light, with a three-or-more colour look per skill (`bowLooks.ts`).
- Cross Fire borrows the Bow's cast, charge, trail and impact effects (`asBow`). Body movement and mechanics stay the Bowgun's.
