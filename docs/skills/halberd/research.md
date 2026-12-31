# Research

## Toram (from sources)
- Draconic Charge: MP 300; activates when full **or when you move**; gathers more rage when sensing danger; only the charge attack is short ranged (8 m). Official notice: https://en.toram.jp/information/detail/?information_id=7088
- Halberd tree (2021, may be outdated): https://toramonlinelexicon.blogspot.com/2021/05/halberd-skill-tree.html
  - Dragon Tooth: MP 500; jumps to the target's current position and returns; two hits; blocks flinch, tumble and stun meanwhile.
  - Strike Stab: MP 200; three hits copying one damage calculation; stronger on ailments, doubled with Halberd.
  - Chronos Drive: MP 400; repeated damage that restores a little MP.
- Assassin Stab: MP 300; front, side or back bonus, judged from where the skill starts. Backstep: MP 100; stronger next Assassin Stab after retreating; MP back against a warning. https://toramonline.com/index.php?threads/skill-tree-assassin-skills.46392/
- **Not verified:** Infinite Dimension's exact behavior, Draconic Charge's combo behavior, frame timings. Coryn Club pages could not be fetched.

## Footage (halberd-solo-1.mp4)
- 36s and 146-151s: combo list. Draconic Charge opens several combos, one toggled off. Smash, Strike Stab, Assault Attack, Blitz Spike also open combos.
- 66-70s: Draconic Charge as a held low stance, then a burst forward.
- Floor zones in several colors warn of boss area attacks.
- The second video was only skimmed.

## Our combo engine
A combo is chosen by its first skill (`activeCombo`). Later steps run from `startNext` when the previous action ends.
Tags change cost and damage in `startSkill`. Hits come from a per-cast `plan`. Interrupts clear the action and queue.
All new skills use this path; there is no side channel.

## Damage
Ours: skill damage x tag modifiers x bonuses, then guard, armor, shield and auto-guard. There is no ATK/DEF formula,
stability, critical hit or proration, so Toram multipliers are not copied. Each hit is resolved separately.
