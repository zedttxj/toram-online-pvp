# Knuckles VFX (#96)

## Rule: two layers per skill
| Layer | Colour | Shape | Motion |
|---|---|---|---|
| **Resonance** | Neighbouring hues | Smooth arcs, rings, ribbons, layered | Travels with the strike |
| **Dissonance** | A clashing hue | Jagged bolts, shards, broken lines | Against the strike, uneven timing |

Resonance says where the force is going. Dissonance says what it hits and how hard.

Supporting guidance: [VFX Apprentice, League of Legends VFX tips](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips)
(one dominant hue with an accent, brightest only on the impact flash, clear primary and
secondary shapes, no lingering). The resonance/dissonance pairing and every composition below
are our design, not something observed in Toram.

## Per skill
| Skill | Composition | Resonance | Dissonance | Shape of the space it uses |
|---|---|---|---|---|
| Slide | Floor arcs, speed lines, brake grit | Teal, one iris line | Amber grit off the brake | Low and horizontal, along the real path |
| Rush | A dart per blow, high and low | Ember to rose | Violet crooked cut, alternating side; ring and bolts on the last | Small, rhythmic, at each contact |
| Triple Kick | Three nested arcs, one per leg | Ember, red, rose | Lime counter-arc on the spin | Large curves around the body |
| Shell Break | Gold lance through a hex plate that cracks | Gold aim lines and lance | Cold cyan plate and bolts | One straight line |
| Sonic Wave | Launch rings, then travelling fronts | Periwinkle | Acid yellow interference | A wave that leaves the body |
| Floating Kick | Ribbons on the flight path, a star per hit | Rose, peach | Indigo four-point star | Airborne diagonal |
| Geyser Kick | Layered water column | Blues | Orange shards falling through it | Vertical |
| Goliath Punch | Embers gather, then ground rings and debris | Crimson, ember, gold | Cold cracks in the coil, violet and cyan recoil | Widest, ground-bound, radial |
| Energy Control | Two shells turning opposite ways | Mint and pale blue | None, on purpose: it is the calm one | A closed volume |
| Energy Counter | The shell bursts, then a rising crescent | Teal | Magenta shatter | Outward, then up |

## Implementation
`src/render/fx/knuckleFx.ts`. All effects are functions of the action frame, so they hold
still during hit-stop. The generic weapon swing and large hit streaks are turned off for these
skills so they don't cover the compositions.

## Known limits
- The game's skill-name callouts and status popups are shared with other classes and unchanged.
- At close range the opponent's weapon crosses in front of punches.

## Knuckles arts

Same two layers. Action effects are in `render/fx/knuckleFx.ts`; effects that outlive an action are drawn from match
state in `render/fx/artsFx.ts`, so they hold whenever the match does.

| Skill | Composition | Resonance | Dissonance |
|---|---|---|---|
| Pursuit Step | Chevrons along the path | Gold | A violet thread lagging behind |
| Abstract Step | The fighter's own body, see-through, finishing the string | Cold blue ghost | Flicker |
| Chariot charge | A spinning spoked wheel, lines drawn into the fist, reach marked on the floor | Ember and gold | Violet sparks from the ground |
| Chariot release | Straight column with forward chevrons | Gold and ember | Indigo helix winding back |
| Asura Aura | Column and opening blades, then two extra pairs of arms | Crimson and gold | Black-violet cracks; violet motes as strain rises |
| Asura released | Fists flying in from behind, high and low | Orange, rose and gold | Every third fist is cyan |

