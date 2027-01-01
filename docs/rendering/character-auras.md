# Character auras (issue #58)

Thin ribbons, small particles and floor effects around each fighter, for the player and the AI alike.
It is cosmetic: it reads the fight and never writes to it.

## See it

`npm run dev`, then open `/demos/aura.html`. All eight classes stand in the real fighter renderer
and loop through rest, anticipation, release and recovery. The page is not part of the production build.

## Three movements

| Phase | When | What it looks like |
|---|---|---|
| Rest | idle | slow ribbons, drifting particles, wandering floor wisps |
| Anticipation (resonance) | windup or held charge | three arms of particles spiral inward on one pulse, ribbons tighten and stay evenly spaced, wisps close in together |
| Release (dissonance), 0.3 s | the frame the skill goes off | colors jump across the wheel, a brief light catches the fighter's feet, particles scatter at odd angles, ribbons kink and fall out of step, shards and two broken jagged rings burst out |
| Recovery (resonance), about 1 s | after the release | particles coast and glide home, colors return, ribbons smooth out |

- Particles keep their positions from one phase to the next, so nothing pops.
- Only skills listed in `SKILL_LIGHT` trigger it. Normal attacks leave the aura at rest.
- An interrupted windup drains straight to recovery, with no burst.
- A skill with a short windup has a short anticipation, because the aura follows the real frames.
- A stored cannon charge and standing buffs keep the energy partly drawn in.
- The phase logic is `auraPhase.ts`, tested by `npm run test:aura`.

## Lighting and visual hierarchy

The character's own shading and the skill effects come first.

- No body glow, no floor light pool and no standing light on the character.
- Floor effects draw under the contact shadow (depth 7.5, shadows are at 8).
- Ribbons and particles use normal blending, so overlaps never burn out to white. Only the
  release shards add light.
- Rest is the quietest state, anticipation is a readable cue, and release is the one bright moment.
- The release light lasts 0.16 s, only for skills of `SKILL_LIGHT` power 2 or 3, and only when the
  shader has a spare slot. It never displaces a skill's light.
- While skill lights already fall on a fighter, the aura fades back (`AURA.duck`).

### Compared with the aura off

Five skills in Practice mode (Snipe, Garyou, Meteor Breaker, Magic Storm, Goliath Punch), same random
seed, every third frame. Values are how much brighter the picture is than with the aura off, in
luminance levels out of 255, averaged over each skill.

| Region | Previous aura | Now |
|---|---|---|
| Around the caster | 16 to 22 | 2.0 to 3.1 |
| Floor and shadow | 12 to 29 | 0.6 to 2.0 |

## Styles and color

Each class has its own particle shape and resting motion, ribbon count, twist, speed and breathing
(`AURA_STYLE` in `src/data/auras.ts`).

| Class | Shape | Resting motion | Ribbons |
|---|---|---|---|
| Katana | petals | drifting back | 2 |
| Sword | diamonds | orbiting | 2 |
| Two-Hand Sword | shards | rising | 3 |
| Halberd | petals | orbiting | 3 |
| Mage | diamonds | sinking | 4 |
| Bow | petals | rising | 2 |
| Bowgun | diamonds | sparks | 3 |
| Knuckles | shards | sparks | 2 |

`palette.ts` derives two sets of colors from the existing theme: neighboring hues for resonance, and
hues from across the wheel plus white for the release. Skill and rival themes still apply.

## Setting

Settings → Gameplay → **Character auras**: Full, Low or Off. Low keeps the floor effects and drops the particles, shards and
ribbons. It is saved in the browser. `?aura=off|low|full` overrides it.
A change applies from the next match.

## How it fits the renderer

- `src/render/aura/CharacterAura.ts` is owned by `FighterView`, so Practice, the AI and both sides get it.
- Ribbons and particles draw at depth 8.6, behind the fighters. They cannot cover a model,
  a weapon or an attack animation. Damage numbers and skill effects draw above it.
- It is separate from the weapon glow and trails, and from skill effects.
- Its release flash lights only its own fighter.
- Particles and shards are created once per fighter and reused. Ribbons, wisps and rings are redrawn
  into one `Graphics` each frame. Scene shutdown destroys everything with the display list.
- It freezes with the fighter during hit-stop, fades when a fighter is nearly invisible or lying
  down, and its floor effects dim in the air.

## Performance

Headless Chrome with a **software** GPU, demo page, eight fighters (four times a match) all casting
together, one 300-frame loop per setting.

| Setting | Draw calls per frame, average / peak | Aura JavaScript, ms per frame |
|---|---|---|
| Off | 50 / 67 | 0 |
| Full | 67 / 91 | 0.58 |

- A two-fighter match should cost about a quarter of that. This is scaled, not measured.
- Frame time on a software GPU says nothing useful about real hardware. Check a low-end phone.

## Recommendations

- Keep the aura driven by fighter state, not combat events, so an interrupt cannot strand it.
- For class work, edit `AURA_STYLE` first.
- `src/hud/quality.ts` lowers the battle resolution on slow devices. The aura could drop to Low when
  that happens. It does not yet.
- The menu character (`heroStage.ts`) has its own glow and was left as it is.
