# Divine Slash effects

## References used
| Source | Principle adopted |
|---|---|
| Toram Divine Slash clip supplied by the developer | Stages: flat flare while gathering, cuts circling the caster, burst at the target, lingering finish |
| [Anime slash kit, three-band shading](https://itch.io/blog/1807906/anime-slash-impact-vfx-kit-for-godot-4-is-out-plus-a-free-lite-version) | White core, one body colour, dark rim, so shapes read without relying on glow |
| [Stylized crescent slashes](https://forums.unrealengine.com/t/mythforge-games-anime-sword-slashes-vfx/2880205) | Hard-edged crescents that break into shards instead of fading |
| [Stylized sword slash breakdown](https://hazelstagner.gay/2025/03/20/stylized-sword-slashes/) | Separate burst and directional sparks; a dark layer for contrast |
| [Genshin Impact VFX breakdown](https://www.vfxapprentice.com/blog/genshin-impact-stylized-vfx-breakdown) | A very short impact flash and clean, graphic particle shapes |
| [Ubisoft Toronto on combat VFX](https://toronto.ubisoft.com/?p=21207) | Keep timing and silhouette readable; more is not better |

These are written sources. No footage or screenshots of Genshin Impact, Wuthering Waves or Honkai: Star Rail was studied.

## Palette
Dark indigo rim `#2a1466`, violet body `#7a3cff`, lilac `#c9a8ff`, gold edge `#ffc24a`, ivory core `#fff6da`.
Violet matches the Katana's Shadowless Slash. Gold marks the cutting edge and the sparks.

## Stages (frames at 60/s; damage lands on 48)
| Frames | Stage |
|---|---|
| 0 to 42 | Splinters spiral into the sheathed blade |
| 9 to 50 | Tilted crescents wind up; ground light gathers |
| 34 to 48 | Cuts and ground light are pulled into the target |
| 48 to 72 | Three crossing cuts, pointed gold-ivory core, broken shockwave |
| 48 to 94 | Fragments drag, cool from ivory to violet, drift up and vanish |

## Still to check in the game
Frame rate, hit-stop, two Divine Slashes at once, window sizes, and contrast on each arena.
