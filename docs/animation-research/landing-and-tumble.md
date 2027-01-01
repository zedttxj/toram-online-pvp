# Landing and tumble research (issue #93)

## Status of the references
**None of these clips has been watched.** They were chosen by title and metadata, so treat them as candidates, not as the source of the new motion.

- Downloading a clip needs a paid RigMuse plan.
- The server offers no preview image of a clip.
- A studio page posing a mannequin at four moments of several clips was requested ("Landing and tumble references 1", in the account's Designs). It is only built while rigmuse.com is open in the browser, and had not been built when this was written.

## Candidates
| Movement | Clip | Length | What the metadata says | Worth checking for |
|---|---|---|---|---|
| Light landing | `Jump_End_Landing_47902` | 0.95 s | Lands with bent knees, arms out for balance | Arm counterbalance, recovery speed |
| Light landing | `Jump_In_Place_Exit_15258` | 0.52 s | Jump exit | A short, quick absorb |
| Heavy landing | `Crouched_Fall_Landing_15417` | 0.6 s | Fall into a crouch | Depth of the hips, torso fold |
| Heavy landing | `Jump_Landing_On_Hands_50934` | 0.8 s | Lands catching on the hands | Probably too acrobatic for a weapon user |
| Forward tumble | `Forward_Roll_34186` | 0.95 s | Roll with arms forward, legs trailing; a loop that travels far | Shoulder-to-hip contact order. A deliberate roll, not a knockdown |
| Forward tumble | `Forward_Roll_43704` | 0.9 s | Roll | Comparison with the above |
| Backward fall | `Backward_Fall_50356` | 1.1 s | Falls backward | Which part lands first |
| Sideways fall | `Sideways_Fall_Left_28834` | 1.4 s | Falls to the side | Limited use: the game is side-on |
| Recovery | `Get_Up_Recovery_Left_53537` | 1.27 s | Gets up from the side | Order of hand, knee, foot |
| Recovery | `Combat_Backward_Get_Up_86431` | 3.22 s | Gets up from the back | Too long for a 30-frame rise; poses only |
| Recovery | `Upward_Hit_Get_Up_43418` | 1.25 s | Gets up after a hit | Returning to guard |

## Did RigMuse help?
- **Search:** partly. It surfaced candidates quickly, with lengths and tags. Many landing results were mid-air loops, and categories needed narrowing by hand.
- **Verification:** no. Without a paid plan or an open browser tab there was nothing to look at.
- **Conclusion:** useful for a shortlist; not yet a reason to add it to the workflow. No project dependency was added.

## What was adapted
These come from ordinary animation principles and from looking at our own frames, **not** from the clips above.

| Mechanic | In our rig |
|---|---|
| Hips take the load, feet stay planted | Each thigh turns half as far as its knee |
| Chest, head, free arm and weapon follow the hips | Added together on touchdown, with a small rebound |
| Heavier weapons sink deeper and longer | Weight per class; every jump falls equally far |
| A body falls faster as it goes, then rebounds | Eased fall, one bounce, breathing while down |
| Direction and force come from the blow | Back or face first; harder hits lift the body |
| Getting up gathers the body under itself | Sit or push up, one knee, stand |
| A hard shove costs a step | Catching step on strong flinches |

## Against our architecture
The rig is side-on with one angle per joint, and `tilt` turns the whole body about the feet. A 3D clip cannot be played on it, so references can only inform key poses and timing. Combat keeps its 75-frame tumble (18 fall, 27 down, 30 rise); all of this is drawing only.

**Code:** `render/landing.ts`, `render/reactions.ts`. **Checks:** `npm run test:landing`.

## Limits
- True sideways falls cannot be shown side-on.
- Lying poses clip slightly: the scabbard, and sometimes hair, dip below the floor line.
- Reviewed as still frames from recordings, not in live play.
