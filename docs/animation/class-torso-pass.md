# Torso and hip pass: Bow, Bowgun, Halberd, Knuckles

Uses the `pelvis`, `chest` and `plant` pose values. Damage, timing and weapon angles on hit frames are unchanged.

| Class | Identity | Where |
|---|---|---|
| Bow | Chest opens into the draw and stays open; hips turn only on power shots | `bow.ts` `BODY` |
| Bowgun | Hunch over the stock, chest thrown back by each shot, hips brace | `bowgun.ts` `BODY` |
| Halberd | Largest hip turn, chest left behind on the wind-up | `styles.ts` `HALBERD_*`, `soulMotion.ts` |
| Knuckles | Hips throw each punch, compact chest, counter-lean on kicks | `knuckle.ts` key poses |

Feet are not planted in hops, leaps, kicks or kneeling shots.

## References
RigMuse study "Bow Bowgun Halberd Knuckle study" was queued (`Archer_Bow_Draw_And_Release_67082`, `Rifle_Firing_Motion_38246`, `Spear_Attack_Forward_18708`, `Left_Right_Hook_Combo_27714`) but had not built, so it did **not** inform these poses.

## Not tested
In the running game. Compared with offline renders only.
