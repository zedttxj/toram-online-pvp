# Dual Sword rework (issue #94)

## Choreography (`src/render/dualSword.ts`)
- A cut travels hips and legs, then torso, shoulders, elbows, blades (`DELAY`). Elbows and blades overshoot and settle.
- One beat per hit. Each beat starts early so the blade arrives on the damage frame (`CONTACT`).
- No change to damage, timing, range or MP.

| Skill | Motion | Effect |
|---|---|---|
| Twin Blades | Near, far, rising pair, turn | One colour per hand, then both |
| Spinning Slash | Low, level, high turn | Tilted loops round the body |
| Aerial Cut | Spring, somersault, deep landing | Two-blade wheel, landing cross |
| Phantom Slash | Cross, rise, turning cut | Long paired lines |
| Shining Cross | Cross down, cross up | Two X cuts |
| Lunar Misfortune | Rise, double thrust | X, then paired lances |
| Storm Reaper | Driving double thrust | Lances inside two loops |

Palette: near blade azure `#2f8cff`, far blade amber `#ff8c1f`. Effects are in `src/render/fx/dualFx.ts`.
Lunar Retreat, Saber Aura and auto attacks keep their previous effects.

## Aerial Cut investigation
It is registered and it activates. It is a follow-up only, so it has no hotbar slot. It needs all of:
1. A **new** press of forward during Spinning Slash, before the active part ends.
2. Spinning Slash having made all its hits.
3. 18 more MP.

**Likely cause of "it does not work":** if forward is already held (walking in when you cast), nothing happens until you release and press again. With no MP it fails silently.
Toram data describes forward input during Spinning Slash. Accepting a held key would be a small input change, but it would also fire by accident for anyone walking forward, so it has not been made.
Checked by `scripts/dualsword-test.ts`.

## References
- Existing notes: `docs/animation-research/dual-sword.md`.
- RigMuse clips found by search, **previews not yet inspected**: `Dual_Wield_Attack_88644`, `Dual_Blades_Swing_Attack_78054`, `Twinblades_Dual_Wield_Attack_27192`, `High_Spin_Great_Sword_Attack_39048`. A frame study is queued as "Dual Sword motion study (issue 94)". None of these informed the motion.
- No new Toram footage was studied.

## Not yet checked
In-game appearance with character art, weapon trails, frame rate, and the other sub-weapons' shared poses.
