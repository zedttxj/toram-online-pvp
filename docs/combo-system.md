# Combo system (issue #50)

Rules: `src/core/combo.ts`. Tags: `src/data/tags.ts`. AI presets: `src/data/aiCombos.ts`. Checks: `scripts/combo-test.ts`.

## Sources
- [S1] Official 2020-10-22 balance notes: https://en.toram.jp/information/detail/?information_id=5739
- [S2] Lexicon, community, 2021: https://toramonlinelexicon.blogspot.com/2021/07/combo.html
- [S3] Forum thread quoting updated tag text (read as a search excerpt only): https://toramonline.com/index.php?threads/questions-about-the-updated-combo-system.52495/
- The official game guide (information_id=6891) gives no numbers. The potum.id guide could not be opened.

## Budget and setup
- **Each skill at most once per combo**, whatever the tag. Another preset may use it again. The editor offers only unused skills, edits with a repeat are refused, saved data keeps the first use, and combat skips repeats. So a chain is also limited by how many skills the kit has.
- 6 configurable preset slots, 20 CP each. Two come filled by default; the rest are added by the player. A skill costs 1 CP, a tag costs 1 CP [S2]. The opener costs 1 CP and takes no tag. So at most 20 skills, or 10 with 9 tags (19 CP).
- One source counts the opener as free; the other two count it, and that is what is used.
- One enabled preset per opener. Skills that can't open combos keep that rule.

## Tags
"Place" is the position in the chain; the opener is place 1. Toram's 100 MP is 10 MP here.

| Tag | Toram | Here | Confidence |
|---|---|---|---|
| Consecutive | MP -100 per place after the opener; damage reduction eased in 2020 [S1-S3] | MP -10 per place; damage -10% per Consecutive used so far, max 90% | Damage formula is uncertain: sources are ambiguous |
| Save | Costs no MP and banks it; -80% damage, recovering 20% per skill; Saves add up; leftover is added to the last skill [S2] | Same. A Save on the last skill pays its own cost | Good |
| Smite | +50%, next skill -50%. 2020: damage "fluctuates", MP doubling removed, once per combo [S1, S2] | +50% / -50%, first Smite only, no MP surcharge or whiff penalty | The fluctuation is not reproduced |
| Swift | Motion 50% faster, not cast or charge, some skills excluded [S2, S3] | Same. Excluded: dashes, blinks, parries, charging | Exclusion list is ours |
| Mind's Eye | At least a graze; ends the combo if the foe resists the skill's ailment [S1, S2] | Ignores Auto-Guard; ends the combo if the foe is immune to the flinch or stun the skill causes | Dodging still works |
| Tenacity | Pay 10% max HP per 100 MP missing; damage penalty removed in 2020 [S1, S2] | Per 10 MP. Refused if it would knock you out | Good |
| Invincible | 10% x place; about 2 s after the skill; first only [S2, S3] | Same | Good |
| Tough | -30% damage taken for this skill and the next [S2, S3] | Same | Good |
| Bloodsucker | Heal (place-1)% of damage; then for 10 s, pay (10-place)% HP for (10+place)% damage [S2, S3] | Same, never below 1 HP | Good |
| Reflection | Counter with a critical normal attack, or cheaper next skill [S2] | **Not supported**: the game has no critical hits, and Zantei already covers countering | - |

Newer tags than these sources may exist; none were found.

## Execution
- Using an opener queues the chain. With Chain OFF only the opener runs.
- Being interrupted, or failing to afford a skill, ends the chain and clears Save's bank.
- Skills the kit can't use are skipped. Places count the skills that do run.
- A melee skill out of range still swings and can miss; the chain goes on.
- Counters and follow-ups that skills add by themselves take no tag.

## AI
Each preset has a role: damage, gap closing, punish, resource or defense. The AI picks by situation, mostly starting a chain when the foe is stunned or recovering. Presets a kit can't open, or that would leave a single skill, are dropped, so kits have 3 to 6. Each sub-weapon of Sword, Halberd and Mage gets a different set. Marksman can only equip Arrows, so it has one set.

## Behaviour changes
- The old SAVE (0 MP, 0-10% damage), SMITE (+50% MP and whiff endlag), BLOOD (35% heal) and INVINCIBLE (i-frames all skill) are replaced by the rules above.
- Matches without combos play exactly as before.
- AI win rates across all class pairs (game AI only, noisy):

| | Katana | Sword | Two-Hand | Halberd | Mage | Marksman |
|---|---|---|---|---|---|---|
| Before | 30% | 46% | 73% | 29% | 49% | 73% |
| After | 38% | 31% | 74% | 29% | 56% | 72% |

Average match length went from 23.8 s to 20.7 s. No damage or HP values were changed. Sword's AI is weaker with chains than with single skills and needs tuning after its planned rework.

## Checks
`npm run test:combo` (exits 1 on any failure), then `npm run build`.
