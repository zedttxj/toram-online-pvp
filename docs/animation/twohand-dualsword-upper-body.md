# Two-Handed Sword and Dual Sword upper body (#95)

Builds on `mage-body-mechanics.md` (`chest`, `pelvis`). A `torso()` layer in each class file runs on attacks only; leg keys and hips-first timing are untouched.

| | Two-Handed Sword | Dual Sword |
|---|---|---|
| Hips | Follow the weight shift | Counter the shoulders |
| Chest | Opens wide on wind-up, folds over the cut | Compact, follows the turn |
| Head | Holds the target | Stays almost level |

![Before and after](images/ths-dualsword-before-after.png)

Shoulders and hands move up to 11 px (Two-Hand) and 8 px (Dual Sword). Legs move at most 2 px. Other classes are unchanged. Spinning Slash and Phantom Slash change very little.

**RigMuse:** candidates `Two_Handed_Sword_Overhead_Attack_68708`, `Two_Handed_Sword_Swing_Attack_25933`, `Dual_Wield_Attack_88644`, `Twinblades_Dual_Wield_Attack_27192`, chosen from descriptions. The [preview scene](https://rigmuse.com/#design=d1798752321785f4063) had not built, so no 3D motion informed this pass.

**Not checked:** in-game art.
