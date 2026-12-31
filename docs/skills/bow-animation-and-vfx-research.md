# Bow: animation and VFX research

For [issue #82](https://github.com/zedttxj/toram-online-pvp/issues/82) (parent #54). Companion to the [skill design and combat reference](bow-skill-design-and-combat-reference.md). Written 2026-12-30.

The clips in section 6 were recorded before the lighting pass.

Nothing here changes frame data, damage or hitboxes. It is all presentation.

## 1. What was studied

### RigMuse motion clips

Stills were posed on a mannequin and compared side by side. The camera is a three-quarter view from behind. Only still frames were inspected, not playback, and no motion data was imported into the game. The boards need the RigMuse account that made them.

| Clip | What the stills show | What we took from it |
| --- | --- | --- |
| `Archer_Bow_Draw_And_Release_67082` | Upright stance, string hand raised high, the body sinks into a very wide stance, draw at shoulder height, release, then the stance narrows again | Sink and widen *before* the draw; raise the bow overhead on the heavy shot; recover from the feet |
| `Bow_Quick_3_Shot_Forward_65245` | Long wide stance held through all three shots; the arms do the repeating work; weight comes back after the last | Rapid shots keep the legs planted, with only a small recoil through the body |
| `Archer_Bow_Release_Upward_40813` | Back arched, weight over the rear leg, bow arm near vertical; after release the arm falls forward as the knees flex | Arrow Rain and Satellite Arrow |
| `Bow_Shot_Leap_40888` | Wide split in the air, then a deep landing on one knee, then a slow rise | Vertical Air's landing |
| `Bow_Shot_Start_Draw_97667`, `Bow_Shot_End_45859` | Feet set first, hands come up after; on release both arms open wide, then lower | Order of parts; follow-through before recovery |
| `Bow_Shot_Walk_Loop_83749`, `Backward_Run_Bow_Aiming_39620` | Legs move under a level, steady upper body; the bow arm stays on the line | Aiming transitions: legs may move, the aim line should not wobble |
| `Mid_Air_Bow_Shot_Loop_78893`, `Bow_Jump_Quick_Shot_Forward_36506` | One knee tucked, the other leg trailing; arms open wide after release | Vertical Air's airborne shape |
| `Bow_Draw_Arrow_66052`, `Bow_Shot_Follow_Through_71764`, `Bow_Draw_Up_26832`, `Bow_Release_Up_88052`, `Archer_Arrow_Draw_Attack_24091`, `Bow_Air_Shot_Release_17938` | First pass: wide draw stance, string arm flung behind after release, arched skyward shots, long lunge for power shots | The poses of the earlier implementation |

Boards: [first pass](https://rigmuse.com/#design=d179860214997011cdd), [draw and rapid shots](https://rigmuse.com/#design=d179863299445639408), [upward and air](https://rigmuse.com/#design=d1798632994765647fd), [aiming movement and air](https://rigmuse.com/#design=d17986337580990fc5a).

### Toram gameplay footage

Five recordings were checked as contact sheets. They show the player small, mostly from behind, often under a cape and very bright effects, so body mechanics can't be read reliably from them. What they do show: actions are identified mainly by effects and timing, long holds before heavy shots (Snipe), a ground circle under a charged Cross Fire, and large warm and cool auras over one another. The body mechanics below therefore come from the motion clips and archery practice, not from Toram.

## 2. Body mechanics

The earlier version blended the whole pose at once between a few keys, so hips, arms and head started and stopped together. That read as a stiff figure moving its arms.

Now every change of pose runs from the ground up. Each part starts a little later than the one before it (share of the change at which it starts):

| Legs, hips | Torso lean | Shoulder turn | Upper arms | Forearms, bow, string | Head |
| --- | --- | --- | --- | --- | --- |
| 0 | 0.10 | 0.18 | 0.24 | 0.32–0.34 | 0.42 |

Two rules sit on top of this:

- **The hips drive while the string is still held.** A few frames before the shot, weight starts moving forward. The string hand opens exactly on the shot frame, so gameplay timing is unchanged.
- **A held draw is alive.** The chest lifts slightly, the shoulders creep further round and the hands tremble, strongest on Snipe.

`head` is a tilt only and the rig has no separate shoulder girdle, so "shoulders" means the torso twist.

## 3. Five phases per skill

Frames at 60 fps, counted from the button press.

| Skill | Anticipation | Load | Drive | Follow-through | Recovery |
| --- | --- | --- | --- | --- | --- |
| Normal attack | 0–4 | 4–11 | 11–16 (shot 14) | 16–20, held to 22 | 22–30 |
| Piercing Shot | 0–4 | 4–10 | 10–17 (shot 14) | 17–22, held to 25 | 25–34 |
| Retrograde Shot | 0–4 | 4–8 | 8–13 (shot 10) | 13–24, held to 27 | 27–38 |
| Cross Fire (load) | 0–5 | 5–11 | 13–21 (raise at 18) | 21–26, held to 27 | 27–31 |
| Cross Fire (release) | 0–9 | 9–19 | 21–27 (shot 24) | 27–35, held to 43 | 43–60 |
| Snipe | 0–10 | 10–20, then aim to 43 | 43–47 (shot 45) | 47–54, held to 65 | 65–77 |
| Arrow Rain | 0–6 | 6–16 | 16–24 (shot 20) | 24–33, held to 35 | 35–46 |
| Satellite Arrow | 0–6 | 6–13 | 13–19 (call at 16) | 19–23, held to 25 | 25–36 |
| Decoy Shot | 0–9 | 9–20, held to 33 | 33–38 (plant at 36) | 38–44, held to 45 | 45–49 |

| Skill | Character | Anticipation → Recovery |
| --- | --- | --- |
| Normal attack | Compact | Small knee dip; draw; short hip push; string arm opens; settle |
| Piercing Shot | Explosive | Crouch over back foot; coil; throw into a long lunge; bow tips forward; rise |
| Retrograde Shot | Evasive | Weight goes *forward* first; crouch draw; hop back; skid low; stand |
| Cross Fire (load) | Gathering | Sink; draw the bow in; thrust it up; lower; ready |
| Cross Fire (release) | Heaviest | Bow raised overhead; drawn down into a wide stance; big recoil; bow rolls forward; longest recovery |
| Snipe | Still | Settle long and low; creeping draw; almost only the string hand moves; longest hold |
| Arrow Rain | Sweeping | Dip; arch to the sky; hips push; bow falls forward over flexing knees; stand |
| Satellite Arrow | Ceremonial | Raise; point straight up; small rise; arm stays up; lower |
| Decoy Shot | Deceptive | Wind back; aim low; plant; step back through it; ready |
| Vertical Air | Acrobatic | Dip 0–3, take off 3–8, shots on 8–23 (each recoil kicks chest and legs), extend 23–31, land on one knee 31–39, rise 39–54 |

## 4. VFX: resonance and dissonance

- **Resonance** carries the skill: its main colour and white, even spacing, concentric or mirrored shapes, movement with the shot.
- **Dissonance** cuts against it: an accent and a third "spark" colour from the other side of the wheel, ragged shapes, uneven speeds and spin, movement against the shot.

Both appear at all four moments: **gathering** (motes spiral in evenly while a few jagged pieces jitter against the turn), **release** and **impact** (an even fan with the shot, a ragged spray against it), and **flight** (an even beat of motes above the trail, stray pieces tumbling off below).

| Skill | Main / accent / spark | Harmonious particle | Clashing particle | Own composition |
| --- | --- | --- | --- | --- |
| Normal attack | amber / vermilion / teal | diamond | needle | small V flash |
| Piercing Shot | cyan / magenta / gold | needle | square | twin helix, through-cones on hit |
| Retrograde Shot | lime / violet / orange | hook | torn shard | crescents opening backwards, two counter-turning diamonds |
| Cross Fire | mint / coral / indigo | even cross | torn shard | glyph circle, wide twin helix, eight-point burst |
| Snipe | ice / crimson / gold | sighting bracket | lightning crack | hairline with red jitter, lock that closes then cracks |
| Arrow Rain | orange / cobalt / rose | feather | needle | rising chevrons, ground ellipses |
| Satellite Arrow | gold / indigo / magenta | four-point star | diamond | pillar with blue fringe, halo rings |
| Decoy Shot | lilac / acid green / orange | pixel square | lightning crack | scan lines and offset slices |
| Vertical Air | turquoise / tangerine / pink | feather | diamond | stacked triangles, feather barbs |

The Bow's arena is dark green, so each effect keeps a dark underlay or disc in the skill's shade colour. Particles live under half a second so the foe is not hidden for long.

## 5. Lighting

Built on the existing character shader and light field ([character lighting](../rendering/character-lighting.md)). `?lighting=off` turns it all off, and Canvas rendering has none of it. Nothing in the match is changed.

- **Two-sided rim light.** The main colour lights one edge of a fighter and the accent lights the other: resonance and dissonance on the body itself. It applies to the archer while drawing or charging, to whoever stands near an arrow or a falling strike, and to the foe on impact.
- **Ground.** Paired pools under a drawn bow (growing with Cross Fire level), under arrows in flight (wider and fainter the higher they are), under falling marks as they close in, under the decoy, and on release and impact.
- **Air.** A soft haze behind the fighters around strong shots.
- **Restraint.** Normal attacks light nothing on fighters or floor. Strikes that stack on one spot are dimmed so they don't add up to white, and `LIGHTING.skill` and `LIGHTING.impact` scale everything.

| Power | Skills |
| --- | --- |
| 1 (short light) | Decoy Shot |
| 2 (charge-up glow) | Piercing Shot, Retrograde Shot, Cross Fire load, Snipe, Arrow Rain, Vertical Air |
| 3 (widest) | Cross Fire release, Satellite Arrow |

Lights off (left of each pair) and on (right):

![lighting](bow-media/lighting.jpg)

The light values were tuned in a software renderer and have not been checked on a real GPU.

## 6. Before and after

"Before" is the previous version of this work (static key poses, two-colour effects); "after" is this change. Each clip shows before on top and after below, from the same scripted inputs, at half speed.

| Skill | Clip |
| --- | --- |
| Normal attack | ![normal](bow-media/normal.webp) |
| Piercing Shot | ![pierce](bow-media/pierce.webp) |
| Retrograde Shot | ![retrograde](bow-media/retrograde.webp) |
| Cross Fire (load) | ![load](bow-media/crossfire_charge.webp) |
| Cross Fire (release) | ![release](bow-media/crossfire.webp) |
| Snipe | ![snipe](bow-media/snipe.webp) |
| Arrow Rain | ![rain](bow-media/rain.webp) |
| Satellite Arrow | ![satellite](bow-media/satellite.webp) |
| Decoy Shot | ![decoy](bow-media/decoy.webp) |
| Vertical Air | ![vertical](bow-media/vertical.webp) |

Key frames: [Piercing Shot](bow-media/strip-pierce.png), [Cross Fire release](bow-media/strip-crossfire.png), [Arrow Rain](bow-media/strip-rain.png), [effects close up](bow-media/vfx-after.jpg).

## 7. Limits and next steps

- Motion was judged from recorded frames and stills. It has not been play-tested by hand, and sound was not listened to.
- The rig is a flat side view: shoulder alignment and torso rotation are only suggested, through the twist value. A separate shoulder-girdle joint would be the next real gain, and would affect every class.
- Vertical Air's leap can carry the Bow near the arena edge, where part of the pose leaves the screen.
