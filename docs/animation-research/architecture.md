# Animation architecture

Cosmetic only: combat decides what happens and for how long; animation draws it.

## Data flow
```
Match (core, 60 Hz)                 fighter state: action, frame, stun, autoSwing, ...
  -> FighterView.sync               turns it into an AnimState
    -> Animator.update              picks a target Pose and eases toward it
      -> Rig.apply                  solve() turns the Pose into joint positions, parts are placed
        -> lighting (WebGL)         shades the finished character
```

## Files (`src/render/`)
| File | Holds |
|---|---|
| `animation.ts` | `Animator`: priorities, idle, run, landing, braking, shared attack shape, `LAG` (which body part moves first) |
| `styles.ts` | Per-class timing (`MOVE_STYLES`) and shared key poses (`swings`) |
| `katana.ts`, `dualSword.ts`, `twohand.ts`, `mage.ts`, `knife.ts` | Choreography per weapon |
| `reactions.ts` | Flinch, stun, tumble |
| `gait.ts` | Run cycle built from foot positions |
| `skeleton.ts` | `Pose`, `solve()`, two-bone inverse kinematics |
| `rig.ts`, `body/` | Builds and places the drawn character; hair and cape spring |
| `FighterView.ts` | Spin, somersault, lift, weapon trails, afterimages, flashes |

## Which animation plays
First match wins (`Animator.target`):

1. Knocked out
2. Tumble or stun
3. Knife Combat flurry, then a dagger skill
4. Any other skill: Dual Sword, Katana, Two-Hand or Mage file, else the shared shape from `styles.ts`
5. Flinch (only if not doing anything else)
6. Auto attack
7. Dodge, block
8. In the air
9. Running
10. Standing: sheathing, landing, braking, breathing

## A skill's shape
The clock is the skill's `startup`, `active` and `recovery` from `src/data/skills.ts`. In the shared shape:
wind-up and coil during startup, one cut per hit during active, then follow-through, a held finish and the
return to stance. `snap` sets how hard the drawn pose chases the target; this smoothing is also what hides
seams between moves.

## Adding things
| Task | Steps |
|---|---|
| Animate a skill, shared shape | Give it a `style` in `data/fx.ts`; add `[windup, strike]` keys in `styles.ts` if none fits |
| Choreograph a skill | Add it to `MOVES` (`katana.ts`), `SKILLS` (`dualSword.ts`), `TRACKS` (`twohand.ts`) or `CASTS` (`mage.ts`) |
| Give a class its own file | Follow `twohand.ts`; call it from the `own =` line in `animation.ts` |
| Class-specific flinch or stun | `CLASS_REACTIONS` in `reactions.ts` |
| Check the result | `sh scripts/animation-report.sh`, then look at the sheet, then play it in Practice |

## Rules to keep
- Hit frames come from the skill data. Never move them to suit a pose.
- Moving the drawn body (`dx`, `lift`, `turn`, `flip`) doesn't move hitboxes.
- A new appearance option must not need new animations: poses are angles, and `solve()` applies body size.
- `animation-report.ts` repeats the grip table from `rig.ts`. Change both together.
