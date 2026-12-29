# Guard durability and Evasion charges (issue #57)

Approved and implemented (see section 9). Numbers under "Proposal" are this game's starting values, not Toram's.

## 1. How the game works today
| Defence | Who | Rules |
|---|---|---|
| Dodge | Everyone | 22 frames, 14 invulnerable, 40-frame cooldown. No charges. Can't cancel skills (except Knife Combat) |
| Block (B) | Two-Hand only | Shield HP 900, takes 90% off frontal hits, drains by the raw damage (+60 more for armor-breaking hits), regains 1.35 per frame (81/s) whenever not blocking, stuns the blocker on break |
| Auto-guard | Sword 15% / 50% off, Halberd 22% / 40% off | Passive chance, frontal, no resource |
| Other | Zantei, Enchanted Barrier, ward skills | Paid for with MP |

**The gap:** dodging is limited only by its cooldown (invulnerable up to 35% of the time). The shield refills far faster than average incoming damage (about 33/s in the issue #51 AI report) and has no delay or recovery threshold.

## 2. Toram research
Confidence: **Official** = Asobimo patch notes. **Community** = fan encyclopedia, 2021, not independently reproduced.

### Official (2020-04-16 Guard and Evasion change)
https://fr.toram.jp/information/detail/?information_id=5255 (English text)

- Guard and Evasion can be manual or automatic, and are granted by equipment.
- Guard works on the front only, and not against meteor or floor attacks. A perfectly timed manual Guard gets a bonus.

| Guard equipment | Damage reduction | Recharge |
|---|---|---|
| Shield | Strong | Fast |
| Two-Handed Sword | Medium | Medium |
| Heavy armor | Medium | Slow |
| Halberd | Weak | Slow |

| Evasion equipment | Uses | Recharge |
|---|---|---|
| Magic Device | 4 | Slow |
| Light armor | 3 | Medium |
| Dagger | 2 | Fast |
| Knuckles (**main weapon**) | 1 | Fast |
| Dual Swords | 1 | Slow |

- Equipping several of these stacks them.
- Guard Recharge and Evasion Recharge stats speed up recovery.

**This differs from the issue's assumption:** the official table lists Knuckles as a *main* weapon. I found nothing saying sub-weapon Knuckles add Evasion.

### Community
- Evasion: https://toramonlinelexicon.blogspot.com/2021/07/evasion-system.html
  - Manual mode doubles the counts above.
  - Base recharge: Knuckles 2.5 s, Dagger 3.33 s, light armor 5 s, Magic Device and Dual Sword 10 s.
  - Repeated use slows recharge; being hit halves that penalty.
- Guard: https://toramonlinelexicon.blogspot.com/2021/07/guard-system.html
  - A gauge in percent. 1 point of gauge gives 1% reduction.
  - A hit costs (damage / max HP x 100) points. A perfect Guard costs half.
  - Base gauge: Shield 75, Two-Handed Sword and heavy armor 50, Halberd 25.
  - Recharge about 1% per second (heavy armor 0.5%).

### Not verified
- Whether anything changed after these dates. A search found no later rework.
- Every community number.

Guard and Evasion are separate resources in Toram.

## 3. Proposal: Guard gauge
A 0-100 gauge replaces shield HP. It drains by share of max HP, so changing HP later doesn't require retuning.

| Rule | Value |
|---|---|
| Cost of a blocked hit | 3 + 3 x (raw damage as % of max HP). A typical hit costs about 7, a heavy one about 12 |
| Cost of holding | 6 per second |
| Armor-breaking hit | Double cost (replaces today's +60) |
| Recharge delay | 1.5 s after releasing Guard or blocking a hit |
| Recharge rate | Medium 12/s, slow 8/s |
| At zero | Guard breaks: today's stun, then **locked until 50** |

| Who | Reduction | Recharge |
|---|---|---|
| Two-Hand | 90% (as now) | Medium |
| Halberd (optional, see decisions) | 50% | Slow |

A full gauge lasts about 16 s of holding with no hits, and after a break Guard returns in roughly 6 s (1.5 s delay, then 4 s to reach 50).

Toram reduces by the gauge's current value. That is **not** proposed: a fixed reduction is easier to read in PvP.

## 4. Proposal: Evasion charges
Our game has no armor, and everyone can already dodge, so each class gets base charges standing in for light armor.

| Source | Max charges | Recharge | Basis |
|---|---|---|---|
| Katana, Sword, Halberd, Mage, Marksman | 2 | 1 charge per 2.5 s | Adaptation |
| Two-Hand | 1 | 1 per 2.5 s | Adaptation: it has Guard |
| + Daggers | +1 | 25% faster | Toram gives daggers charges and fast recharge |
| + Knuckles | +1 | unchanged | **Our deviation**; Toram lists main-hand only |
| + Dual Sword | +0 | 25% slower | Toram: slow |
| + Arrows, none | +0 | unchanged | Not listed |

- Cap 3. Charges refill one at a time. One dodge costs one charge, whether or not it avoids anything.
- Keep the 40-frame cooldown and 14 invulnerable frames.
- Sustained invulnerability drops from up to 35% to about 9%, with a burst of two or three dodges.
- Magic Device doesn't exist here, so Mage gets no Toram bonus.
- Toram's use penalty is left out: it is hard to show on screen.

## 5. Interactions
| Case | Proposal |
|---|---|
| Stunned, flinched or tumbled | Can't Guard or dodge; charges keep refilling |
| During a skill or combo | No change: neither is possible |
| Multi-hit and projectiles | Each hit costs gauge; one dodge can avoid several hits inside its frames |
| Magic Cannon above 100% | Still goes through Guard; a dodge still works |
| Mind's Eye | Still skips Auto-Guard only |
| Damage over time | Neither defence stops it |
| Auto-guard, Zantei, Barrier | Unchanged and cost no gauge or charges |
| Practice dummy | Unaffected |

**Players and AI** share the same state on `Fighter`, so the AI can't dodge or block without the resource. The AI should block only above 25 gauge and keep its last charge for heavy or winding-up attacks.

## 6. Expected effects and risks
- **Daggers gain**, which may help Sword/Daggers and Halberd/Daggers, both weak in the issue #51 report.
- **Two-Hand** gets one dodge and a limited Guard, so it could become much weaker against fast or ranged kits.
- **Matches may get shorter**, since fewer attacks are avoided. Re-check the 240 s timer and HP.
- The AI dodges rarely and doesn't react well, so AI results will understate the effect. Human playtests are needed.

## 7. Decisions taken
Halberd has no manual Guard yet, Knuckles keeps its +1, and there is no perfect-Guard bonus yet.

## 9. As built
- All numbers: `src/data/defense.ts`. Class base values: `src/data/classes.ts`. Sub-weapon bonuses: `src/data/subweapons.ts`.
- **One difference:** holding Guard until it empties locks it without a stun. A self-inflicted stun would also have granted 30 s of stun immunity.
- **Future armor:** `Loadout.equipment` is a list of pieces, each with its own `defense` numbers (charges, recharge, reduction, Guard recharge and cost, Auto-Guard chance, or granting Block). Templates are in `src/data/equipment.ts`. Modifiers add up and are capped. No menu equips them yet, and it is not saved between sessions.
- Tests: `npm run test:defense`.

### Effect on AI matches (30 per class pair)
| | Katana | Sword | Two-Hand | Halberd | Mage | Marksman |
|---|---|---|---|---|---|---|
| Win rate before | 49% | 50% | 47% | 53% | 48% | 52% |
| Win rate after | 62% | 49% | 51% | 51% | 45% | 42% |

Average match 77.9 s to 75.8 s. Successful evades 7.0 to 5.2 per match. The AI never ran out of charges or broke a Guard, so **these limits have not been tested by AI play**. Giving Katana one base charge only lowered it to 59%.

