# Handoff: issue #23

Snapshot of 2026-12-26, `main` at `e11c59f`. The issue text is in [../issues/23.md](../issues/23.md).

## The ask, in one paragraph
Make characters move and fight more like Toram Online, per weapon, using real Toram footage; keep the shared
skeleton, the appearance system and the combat rules.

## History
| Issue | Topic | Delivered by |
|---|---|---|
| #21 (earlier, closed) | First motion research, weight and follow-through, planted run | PR #22 |
| #24 | Dual Sword | PR #25, later skills in PR #46 |
| #26 | Katana | PR #32 |
| #33 | Two-Handed Sword | PR #40 (its text says it closes #23, not #33) |
| #41, #59 | Materials and lighting; body model | PR #56 |
| #42 | Mage | PR #43 |
| #53 | Class balance audit (filed under #23, not animation) | PR #55 |

All six sub-issues (#24, #26, #33, #41, #42, #53) are closed. #23 was closed once by PR #40's wording and
reopened. #19 (skill research per class) is open and overlaps this.

## Acceptance criteria
| Criterion | Status | Evidence and what is missing |
|---|---|---|
| Toram references for every weapon | **Partial** | Studied: Katana, Dual Sword, Two-Hand, Mage. Halberd, one-handed Sword, Knuckles, Bow have links only |
| Timestamps and observations recorded | **Partial** | [reference-videos.md](reference-videos.md), table 1. None for the four above |
| Architecture reviewed | Done | [architecture.md](architecture.md) |
| Idle and ready stances improved | **Partial** | Distinct for Katana, Dual Sword, Two-Hand, Mage. Sword and Halberd barely differ from the base stance |
| Basic attacks have preparation to recovery | Done in code | The shared shape and each weapon file. Quality not judged by playtest here |
| Weapons distinguishable | **Partial** | Four have own choreography; Sword, Halberd, Marksman share keys |
| Movement and footwork more natural | **Partial** | Foot-planted run (PR #22). One gait for forward and back |
| Dodge and defense transitions | **Partial** | Own dodge and block only for Dual Sword and Two-Hand |
| Combo transitions not disconnected | Measured, not judged | No pair has its largest hand jump at the seam ([measurements.md](measurements.md)). Pose smoothing makes that likely by itself, so watch combos in play. Early hand-overs (Phantom Slash, Lunar Misfortune) have the largest seams, 14 to 15 px |
| Works with different appearances | Done for the skeleton | 25 body sizes, no broken joints. Clipping of clothes and weapons not checked |
| Combat and balance unchanged | **Not as written** | PRs #32, #40, #43 and #46 changed skills in `src/core/` and `src/data/`, as their sub-issues or titles asked. Decide whether this criterion means "animation work alone", and reword it |

## Open work, suggested order
1. **Halberd.** Watch the footage, then add `halberd.ts`: stance, two autos, Sweeping Crescent, Dragon Lance, block, dodge.
2. **Support skills.** Haste Stance, Focus Stance and Knife Combat wind up and cut like an attack for Katana, Sword and
   others ([katana sheet](poses/katana.svg)). Two-Hand already has a calm `settle` pose to copy.
3. **One-handed Sword**, then **Bow** (timestamps in the issue), then **Knuckles**.
4. Own dodge and block for Katana, Halberd, Mage, Marksman.
5. A separate guarded step for backing away.
6. Decide what to do with the [unmerged Katana work](unmerged/README.md).

## Not verified
- Nothing here judges whether animations look right. That needs a person playing.
- The measurements are of joint positions, taken headless, without combo tags or speed changes.
- Videos in tables 2 and 3 were not watched.

## Moving the issue elsewhere
1. Refresh the copies: `node scripts/export-issues.mjs 23 19 21` (add `GITHUB_TOKEN` if the repository is private).
2. Move `docs/`, `scripts/` and the code together: the documents link to each other with relative paths.
3. Create the new issue from the body in [../issues/23.md](../issues/23.md). `@names` are already neutralised.
4. Recreate open work from the list above rather than reopening the closed sub-issues.
5. Carry over what git and the export don't hold:
   - the owner's recordings listed in [reference-videos.md](reference-videos.md);
   - any attachment listed at the end of an exported issue;
   - labels, milestone and project board settings.
6. Issue and PR numbers will change. In the old tracker, `#n` in these documents means the numbers in `../issues/`.
7. Avoid "Closes #N" for a parent issue in a child's pull request.
