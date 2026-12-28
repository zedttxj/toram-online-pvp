# Facial design guidelines (issue #66)

## Constraints of this game
The head is a side view on an 80x124 canvas, a few dozen screen pixels tall in battle. One eye shows. Jaw
and nose changes move the outline by 1 to 3 canvas pixels: clear in the creator's close-ups, barely visible
in a fight. **Eyes, brows and hair carry identity at play size**; spend art time there first.

## References
- [AnimeOutline: face structure](https://www.animeoutline.com/how-to-draw-anime-face-structure/): eyes below
  the middle of the head, nose between eyes and chin, mouth just above the nose-to-chin midpoint, rounded outline.
- [AnimeOutline: face styles](https://www.animeoutline.com/how-to-draw-different-styles-of-anime-heads-faces):
  stylized faces have rounder chins and larger, taller eyes; the nose shrinks or disappears.

## Options
| Feature | Choices |
|---|---|
| Face shape (jaw, chin, cheek) | Standard, Soft, Sharp (with cheekbone line), Square, Youthful |
| Nose | Standard, Small, Button, Strong |
| Eyes | Round, Sharp, Narrow, Gentle, Wide, Upturned, Sleepy, Closed (stylized) |
| Iris | Standard, Large, Small, Sparkle |
| Lashes | None, Soft, Long |
| Brows | None, Soft, Straight, Arched, Angled, Worried, Thick |
| Mouth | Standard, Smile, Grin, Flat, Frown, Open, Smirk, Tongue, Cat |
| Markings and scars | Slash, Stripes, Fang, Brow stud, Cheek scar, Eye scar, Bandage, Tattoo |

Forehead and hairline have no option of their own: hair covers them in nearly every style.

## Expressions
A preset sets brows and mouth: Neutral, Happy, Confident, Determined, Angry, Sad, Surprised, Smirk, and two
stylized ones (Playful, Cat smile). It is a fixed look. It does not react to the fight.

## Three directions, for a decision
![Current and three directions](images/face-directions.png)

| Direction | Face | Nose | Eyes | Brows, mouth | Trade-off |
|---|---|---|---|---|---|
| A: Heroic | Sharp | Strong | Upturned, small iris | Angled, flat | Most distinct outline; reads older and sterner |
| B: Soft | Soft | Button | Round, sparkle, long lashes | Arched, smile | Closest to today's face; sparkle is lost at play size |
| C: Bright | Youthful | Small | Wide, large iris, soft lashes | Soft, grin | Eyes read best in battle; leans young |

**Recommendation:** keep today's face as the default and ship these as presets. Any of them can be chosen
today, and none is gender-locked. If one should become the game's new default, that is the owner's call.

## Rules for new face art
- Forehead to nose bridge is shared by all shapes, so eyes, hair and hats line up.
- Keep front hair clear of the eye (x 43+, y 26+).
- Brows draw over the bangs so an expression always shows.
- The classic and Canvas model shows eyes, brows, mouth and markings, but not face shape or nose.
