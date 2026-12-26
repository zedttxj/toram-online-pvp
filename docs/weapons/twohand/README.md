# Two-Hand Sword

**Identity:** slow, committed, heavy blows that reward setting them up. The class keeps its Shield block and gains one limited counter-defence (Gladiate).

| Plan | Skills |
|---|---|
| Set up a stun, then cash it in | Earth Cleaver → Hammer Slam |
| Layer delayed damage | Lunar Slash → any other attack |
| Build during autos, spend at range | Storm Blaze |
| Finish through pressure | Meteor Breaker |
| Close the gap | Sonic Blade |
| Weather a trade | Gladiate |

- [skill-research.md](skill-research.md): Toram facts and sources
- [skill-design.md](skill-design.md): roster, numbers, rejected skills
- [animation-references.md](animation-references.md): footage notes and motion design

## Combo openers
Every skill declares `comboOpener`. `canOpenCombo()` in `core/loadout.ts` is the one rule used by validation, combat and the editor. A saved combo with an ineligible first slot is kept but never runs (the project's existing rule). The skill still works alone and in slots 2 and 3. Only Gladiate is ineligible today; other classes are unchanged.

## Code
- Motion: `render/twohand.ts`, beside `katana.ts` and `dualSword.ts`.
- `ClassDef.extraSkills` adds class hotbar skills.
- `echo`, `repeatBoost`, `wind`, `ward`, `vsStunned`, `freeRepeat` and `invulnerableUntil` are ordinary `SkillDef` fields.

## Not verified
- **Not run in a browser.** Phaser was not available, so effects, textures, HUD, Practice mode and menus are untested.
- **Balance is unplayed.** In 1500 AI-vs-AI games the class won about 73% before this change and 78% after. The AI picks skills at random, so treat this as a smoke test.
