# Two-Hand Sword motion timing (issue #86)

No game values are changed. Numbers are from `main` at `bd83910`, after the Block and evasion rework. This is the evaluation and recommendation the issue asks for first.

## Recommendation

1. **Don't speed up skills.** For quicker combos, use Swift on steps 2 and 3.
2. **Keep the normal attack at 14 ticks for now.** Every step that is noticeable in the numbers
   also removes much of the chance to answer it.
3. **If it still feels slow after you play it**, try 12, not 11, and retest with people.
4. **Decide after #85.** Soul Hunter adds evasion and HP trading, which will move these results.

## A correction to the premise

The issue says Two-Hand was slowed because it won too rarely. The repo records the opposite:
[issue-44](../../balance/issue-44.md) added the wind-up and longer startups because Two-Hand won
95% against Katana. [issue-51](../../balance/issue-51.md) then cut its damage by 20%.

## Current timing (60 ticks = 1 s; hit pauses not counted)

| Action | Ticks to first hit | Ticks busy | With Swift |
|---|---|---|---|
| Normal attack | 14 | can walk; repeats every 48 | n/a |
| Earth Cleaver | 30 | 64 | 43 |
| Hammer Slam | 24 | 48 | 32 |
| Lunar Slash | 24 | 50 | 34 |
| Sonic Blade | 22 | 46 | 46 (dash, excluded) |
| Storm Blaze | 24 | 50 | 34 |
| Meteor Breaker | 32 | 80 | 54 |

Measured with `scripts/ths-frames.ts`.

## Where the slow feeling can come from

- **Commitment.** A skill locks walking and dodging until its recovery ends, and recovery is 22 to
  34 ticks. This is read from the code and frame data; feel was not playtested.
- **Combos don't cancel recovery.** The next step starts when the previous one has fully ended.
- **Normal attacks have a 14-tick delay** that other classes don't. The attack *rate* is the same
  for everyone (one per 48 ticks), so shortening the delay doesn't add swings.
- **Wind-ups get cancelled.** About 42% never strike with the game AI: roughly 40% of those by
  its own block, 40% by its own skill and 20% by being hit. Players may cancel far less.

## Swift

- Works on five of six skills: a third less time (that is 1.5x speed), same hits and damage.
- It can't be put on the opener, so a one-skill press is never faster.
- **It shortens Meteor Breaker's invincibility from 18 ticks to 12.** Keep this in mind for #85.
- The default AI combos don't use it, so earlier balance runs never tested it.

Against untagged follow-ups, Swift raised AI win rate from 42/24/23% to 45/30/29% (game AI,
reactive, evasive). Against the current default tags it is about even (45/29/30%): taking Swift
means giving up Smite or Consecutive.

## AI tests

`scripts/ths-timing.ts`, 1000 matches per cell against the other five classes, both sides.
"Reactive" dodges a wind-up after 15 ticks; "evasive" also steps away.

| Variant | Game AI | Reactive | Evasive |
|---|---|---|---|
| Current | 45 | 29 | 30 |
| Wind-up 11 | 55 | 37 | 35 |
| Wind-up 9 | 62 | 41 | 42 |
| Skill recovery -4 | 55 | 38 | 38 |

A 15-tick bot can't react to any of these wind-ups, so this table understates what a shorter
one removes. With faster bots (reactive):

| Wind-up | 9-tick reaction: win / attacks that land | 12-tick reaction |
|---|---|---|
| 14 (current) | 28 / 39% | 35 / 50% |
| 13 | 28 / 41% | 41 / 55% |
| 12 | 40 / 49% | 44 / 60% |
| 11 | 51 / 60% | 44 / 66% |

### By opponent (current timing, game AI)

Katana 28, Sword 11, Halberd 86, Mage 51, Marksman 51. The 45% average hides this spread. A
blanket speed-up also raises the matchups already in Two-Hand's favor (Halberd 91 at wind-up 11).

The averages fell since before the rework (game AI 48, reactive 40, evasive 38). That is a
balance question rather than a timing one: the Sword matchup, at 11%, is the thing to look at.

## For #85

- Two-Hand now holds **one** evasion charge, and a skill still can't be dodge-cancelled.
- Swift compresses invincibility along with the motion, so set Soul Hunter's i-frames knowing that.

## Footage

Recorded against a standing dummy, to show timing only, not hit rate.

![Normal attack, 14 vs 11](media/ths-normal-attack-14-vs-11.gif)
![Combo without and with Swift](media/ths-combo-without-vs-with-swift.gif)

## Limits

- Bots aren't players. They react on a fixed timer and pick skills largely at random.
- No human playtest. Walking-to-attack responsiveness was not measured by feel.
- Win rates move a few points with other seeds.
