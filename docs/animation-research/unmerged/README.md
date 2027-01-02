# Unmerged work

Work that was finished but is not in the game.

| Work | Notes |
|---|---|
| Katana motion and three more skills | below |
| Character aura and energy effects (#58): decided against | [character-aura.md](character-aura.md) |

## Katana motion and three more skills

`katana-motion.patch` is work requested after the sub-issue for Katana (#26) was closed. **It is not in the game.**
It is kept here so it isn't lost.

| | |
|---|---|
| Based on | commit `d996e39` |
| Adds | Hasso Happa, Sakura Ranman, Pulse Blade; turning about the spine; whole-body Katana poses; Kasumisetsu hits spread out |
| Changes combat | Yes: new skills and new Kasumisetsu timing |
| Applies to current `main` | No. It conflicts, including in `src/core/` and the rig |
| Balance | Untested |

To read or try it as it was written:

```sh
git checkout -b katana-motion d996e39
git apply /path/to/a/copy/of/katana-motion.patch   # copy it out first: it isn't in that commit
```

Porting it means redoing the changes on top of the current rig and body model, not replaying the patch.
