# Project-wide testing and audit (first pass)

For issue [#76](https://github.com/zedttxj/toram-online-pvp/issues/76). Tested 2026-12-27 on `main` at `892d6da`.
No game code was changed in the deliverable.

## QA audit status: `main` at `9040566` (2026-12-31)

| ID | Finding | Status | How it was checked |
|---|---|---|---|
| QA-01 | Airborne knockout stays in mid-air | **Open** | Reproduced by inputs (`y = 485`, floor 540) and in the running game |
| QA-02 | Legs barely move when walking during an auto attack | **Open** | Animator repro. Also Bowgun (10 of 11 frames) and Knuckle (5 of 11). Dual Sword unaffected |
| QA-03 | Airborne auto attack uses the grounded stance | **Open** | Animator repro, same leg angles (Sword, Two-Hand, Halberd, Marksman) |
| QA-04 | No pause or leave | **Resolved** (#116, #118) | Esc or the pause button stops the fight; Keep fighting and Leave battle work. Checked on desktop and an emulated phone (pause and resume) |
| QA-05 | A follow-up takes Smite's penalty | **Open, needs a rules decision** | Aerial Cut 0.5, then Arcane Cross 1.0 |
| QA-06 | CI does not run the combo tests | **Open** | `deploy.yml` runs only `npm ci` and `npm run build` |

### Overlap with work in progress
- **QA-01:** fix can stay in `FighterView` (drop the drawn body); `Match.ts` need not change. `feat/aura` and draft PR #74 also edit `FighterView`.
- **QA-02, QA-03:** both are in `animation.ts`, which the #95 branches are changing now (the Katana one touches the run-legs line and the Katana auto attack). Ask their owner before anyone patches it.
- **QA-05:** shared combat code. Waiting on the decision.
- **QA-06:** no overlap found. Add `- run: npm run test:combo` before the build step. Adding every test script would fail today: `test:mage` has 5 failures on `main`.
- Draft PR #74 and `enhance/motion` conflict with current `main`, so their owners will need to rebase. PR #74's fall code is for jump landings, not knockouts.

None of the open branches looked at here fixes QA-01, 02 or 03 as far as their diffs show.

### Suggested order
1. QA-06 (one line).
2. QA-05 decision.
3. QA-01.
4. QA-02 and QA-03 together, after the #95 animation work lands.

---

The rest of this file is the original audit, as written against `892d6da`.

## Summary

| ID | Finding | Type | Severity | Priority |
|---|---|---|---|---|
| QA-01 | A fighter knocked out in the air stays there | Confirmed bug | Medium | P2 |
| QA-02 | Legs barely move when walking during an auto attack | Confirmed bug | Medium | P2 |
| QA-03 | Auto attack in the air uses the grounded stance | Confirmed bug (visual) | Low | P3 |
| QA-04 | No way to pause or leave a battle | Missing function, no written requirement | Medium | Team decision |
| QA-05 | An automatic follow-up absorbs Smite's penalty | Needs a rules decision | Medium | Team decision |
| QA-06 | The deploy workflow does not run the combo tests | Process suggestion | Low | P3 |
| S-01 | Fighters and weapons pass through each other | Design suggestion | - | Team decision |

Nothing found blocks play.

## Baseline

- `npm ci`, `npm run build`: pass.
- `npm run test:combo`: 0 failures.
- Practice on all six classes (seven kits, including Dual Sword): no console errors in the capture run. See [sheet](evidence/class-animation-sheet.png).

## Findings

### QA-01: Airborne knockout freezes in mid-air
- **Subsystem:** match end, knockout animation.
- **Steps:** Start a battle. Jump and take a finishing hit before landing (or let the timer expire while a fighter is airborne).
- **Expected:** the body falls to the floor.
- **Actual:** it rotates into the lying pose at the height where it was hit.
- **Evidence:** [screenshot](evidence/ko-airborne.png) (state forced in the browser). [repro-airborne-ko.ts](evidence/repro-airborne-ko.ts) reaches it through real inputs: winner set, `y = 485`, floor `540`.
- **Cause:** `Match.step` returns once there is a winner, so gravity stops (`src/core/Match.ts`).
- **Suggestion:** drop the drawn body in `FighterView`, leaving combat rules alone. PR #74 (draft) edits this file, so agree with its author first. The problem also reproduces in the simulation on that branch.

### QA-02: Foot sliding while walking during an auto attack
- **Subsystem:** animation priority, `src/render/animation.ts`.
- **Steps:** Practice, Two-Hand Sword, Auto attack OFF. Press V, then hold D or A.
- **Expected:** legs keep stepping while the body moves.
- **Actual:** the swing pose overrides the run cycle, so the body glides.
- **Evidence:** [repro-animation.ts](evidence/repro-animation.ts). Frames with almost no front-thigh movement: Two-Hand 21 of 25, Katana, Sword, Halberd and Mage 7 of 11, Marksman 10 of 11. Dual Sword is not affected, because moving cancels its swing.
- **Note:** `data/ampr.ts` says V is meant to work while moving.
- **Suggestion:** apply `runLegs` over the attack pose while moving, as `Animator.update` already does for the Katana resheathe. Present on PR #74 too.

### QA-03: Grounded stance during an airborne auto attack
- **Steps:** Jump, then press V before landing (Sword, Two-Hand, Halberd or Marksman).
- **Expected:** legs stay in an airborne pose.
- **Actual:** leg angles are identical to the ground attack.
- **Evidence:** [repro-air-and-smite.ts](evidence/repro-air-and-smite.ts).
- **Related, from code reading only:** skills can be used in the air, and the skill branch also comes before the airborne one. Not judged visually.
- **Suggestion:** keep the airborne legs and use the attack's upper body.

### QA-04: A battle cannot be paused or left
- **Steps:** Enter Battle, press Esc.
- **Expected (my assumption):** a pause or exit option. Practice has Exit (Esc).
- **Actual:** the match continues. There is no on-screen button either.
- **Suggestion:** add Esc and a touch button with a confirmation. This could belong in #68 (battle HUD).

### QA-05: Follow-up takes the Smite penalty
- **Setup:** Sword with Dual Sword; combo Trigger Slash, Spinning Slash (Smite), Arcane Cross.
- **Without the follow-up:** damage multipliers are 1, 1.5, **0.5**.
- **Pressing forward for Aerial Cut:** 1, 1.5, Aerial Cut **0.5**, Arcane Cross **1**.
- **Why it matters:** a player can move the penalty from a combo skill onto the added follow-up. `docs/combo-system.md` says "next skill -50%" and that follow-ups take no tag, but not which counts as next.
- **Question:** is this intended? If not, the fix is in shared combat code (`startSkill`, `comboStep`), so I would wait for approval.

### QA-06: Combo tests are not run in CI
`.github/workflows/deploy.yml` installs and builds but does not run `npm run test:combo`. Adding that step would catch combo regressions before deploy.

### S-01: No body separation (subjective)
Fighters can stand inside each other, and the Two-Hand blade overlaps the opponent at ordinary distances. This may be intentional (dash-through skills rely on passing). Changing it would affect combat, not only visuals.

## Already known, not filed again

- Class, sub-weapon, opponent, combos and arena reset on reload. Listed in `docs/ui-design/main-menu-and-mmorpg-interface.md` (problem 9, open question 3). Class reset confirmed here. #69 is closed, so someone should decide whether this still needs tracking.
- Phone portrait battle controls are very small (hotbar about 21 CSS px tall at 390 px wide). Same document, problem 4; #68 is open.
- Missing per-weapon animation (Halberd, Sword, Marksman, support skills, block and dodge): `docs/animation-research/HANDOFF.md`, #23.

## Limits of this pass

- Headless Chromium with software rendering and still frames. Smoothness, timing feel and sound were not judged.
- Not tested: combo editor, appearance options and clothing clipping, block and dodge visuals per class, hit reactions in motion, AI quality, balance, real touch devices.
- Read: README, animation handoff and architecture, combo and sub-weapon docs, issue index, and the core, input and main animation code. Other docs were searched or not opened.
- Duplicate check: issue list titles, plus keyword searches of several issues. Comments were not reviewed.

## Running the repro scripts
From the repository root, with this folder copied to `docs/qa/`:

    npx esbuild docs/qa/evidence/repro-animation.ts --bundle --platform=node --outfile=/tmp/r.cjs && node /tmp/r.cjs

The airborne knockout case in `repro-animation.ts` misses its hit; use `repro-airborne-ko.ts` for QA-01.
