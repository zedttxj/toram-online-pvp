# Design and balance (adaptations, not Toram rules)

| Skill | MP | Damage | Timing (startup/active/recovery) | Risk and counterplay |
|---|---|---|---|---|
| Draconic Charge | 30 | 90 + 70, x0.55-1.0 by rage | up to 90 held, then 8/24/30 | Interruptible while held; path fixed at release |
| Dragon Tooth | 45 | 40 + 105, skips auto-guard | 16/22/22 | Walk away after take-off; can't be interrupted but takes damage |
| Strike Stab | 16 | 3x26, +10 each vs ailment | 11/15/18 | Short commitment |
| Chronos Drive | 36 | 50 + 6x12 | 18/6/26 | Ticks can be dodged; recast replaces |
| Infinite Dimension | 30 | 5x20 | 30/40/24 | Warned circle; walk out |
| Assassin Stab | 30 | 60 front, 150 back | 14/6/24 | Back hit needs a busy or stunned foe |
| Backstep | 8 | - | 1/1/18 | +30% on next back stab within 4s |

## Draconic Charge states
held -> (move press | full) released -> dash (10 ticks) -> thrust -> burst -> recovery.
A hit interrupts; Dodge cancels (MP lost). A warning on you fills rage and holds it until you move or the warning ends.
Forced release after 600 ticks. In a combo, rage starts at 35 per earlier slot (max 70): our proposal, not a verified Toram rule.

## Choices to confirm
- Warnings show for any area, around or `warns` skill, for every class (includes Meteor Breaker). This is a shared change.
- "Side" attacks don't exist in a side view: only front and back.
- Chronos/Infinite refund: +3 MP per hit, one cast per mark, so the pair always loses MP.

## Class comparison (from the numbers, not play testing)
Halberd now closes 160-360 px (charge) or 420 px (Dragon Tooth), slower to damage than Katana, with more ways to be punished while committed.

## Testing
35 headless checks of mechanics and failure cases passed against the real match engine; typecheck and build pass.
Clips viewed: Dragon Tooth, charge (full, warned-and-released, warned-too-late). Chronos + Infinite and Backstep are
recorded but not reviewed. No clip yet: front Assassin Stab. Strike Stab combo and early release were recorded, not reviewed.

## Known issues and next
- No human play test; AI-vs-AI win rates and frame rate not measured.
- Skipped: Flash Stab, Cannon Spear, Buster Lance, Dive Impact, Dragon Tail, Deadly Spear (add after the core is tuned).
- No network play, so latency could not be tested.
