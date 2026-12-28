# Hairstyle research (issue #66)

## What the game had
Five styles (shaggy, ponytail, long, crop, spiky), each a fixed front and back drawing, and eight colors.
No side or tied pieces, no second color, no textured hair. Hats were drawn over the same hair.

## References
| Source | What it says | What we took from it |
|---|---|---|
| [Toram Online creation guide](https://www.touchtapplay.com/how-to-make-a-new-character-in-toram-online/) (third party, may be dated) | Front and back hair are picked separately, then color | Split hair into parts that mix |
| [AnimeOutline: drawing anime hair](https://www.animeoutline.com/how-to-draw-anime-and-manga-hair-female/) | Hair is drawn in clumps, as front, sides and back; covers hime cut, pigtails, buns, curls, hair over one eye | Clumped polygons, never strands; front, side, back and tied layers |
| [Code My Crown (Open Source Afro Hair Library and Dove)](https://gamedeveloper.com/business/code-my-crown-guide-released-for-black-hairstyles-in-games) | A free guide to textured and protective styles for games | Consult it before final textured art |

The styles here are original shapes. None is copied from another game or character.

## Community feedback
We found no usable player feedback about Toram's hairstyles. These are from other games:

- Textured hair: the Code My Crown coverage reports complaints about matted cornrows, missing parts, oversized
  "disco" afros, unstyled locs, and rarely offered fades. It cites a survey in which 85% of Black gamers said
  games represent textured hair poorly.
- Hats: a [Final Fantasy XIV thread](https://forum.square-enix.com/ffxiv/threads/524505-Female-Midlander-Hairstyle-Issue)
  reports bangs vanishing, or whole styles going bald, under some hats.
- Clipping and choice: [FFXIV players](https://forum.square-enix.com/ffxiv/showthread.php?p=5884317) report
  headbands and goggles clipping through hair, and ask for every style to be open to every character.
- Volume of options: [Diablo IV players](https://sportskeeda.com/mmo/please-let-us-change-hair-appearance-tab-diablo-4-fans-react-lack-hair-customization-options)
  asked for more styles and colors, and to change them after creation.

So: no style is tied to a gender or class, everything can be changed at any time, and a hat trims hair to its
brim without swapping it for something else.

## Catalog (31 styles)
| Group | Styles |
|---|---|
| Short & layered | Shaggy, Crop, Spiky, Hero layers, Messy medium, Wolf cut, Bob, Side-swept, Edgy sweep |
| Long | Long, Long straight, Hime cut, Flowing, Long waves |
| Tied | Ponytail, High ponytail, Low tail, Side tail, Twin tails, Single braid, Bun, Twin buns |
| Textured | Curly, Afro, Afro puffs, Locs, Box braids, Cornrows |
| Shaved | Buzz cut, Fade, Undercut |

A style is only a combination of four parts (bangs/top, sides, back, tied), and any part can be swapped.
Colors: 16. Second color: tips, a streak, or the hair behind. Tips are a hard two-tone edge, not a smooth gradient.

![All styles](images/hairstyles.png)

## Animation, clipping and lighting
Back and tied parts trail on the same spring as before. Twin tails swing less, or the far one pulls loose.

![Long and tied styles in motion](images/hair-in-motion.png)

Under covering headwear (mage, marksman, traveler, shinobi, paladin) the new parts are cut at the brim. The
five original styles are drawn as before, so existing characters don't change.

![Hair under headwear](images/hair-under-hats.png)

What still needs work, judged by eye:
- Locs and box braids are dense and busy at battle size. They need an artist's pass, ideally with someone who
  knows these styles.
- Cornrows, buzz and fade are hard to tell apart at battle size.
- Long hair covers much of the cape.
- Nothing bends: a tied part turns as one piece.
- The game has one camera angle (side view, mirrored to face left), so "several angles" could not be tested.

The pictures come from a stand-in renderer, not from Phaser.
