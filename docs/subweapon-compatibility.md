# Sub-weapon compatibility

Rules live in `src/data/compatibility.ts`. They follow the table in issue #15.

| Project class | Toram weapon | Knuckles | Arrows | Daggers | Dual Sword | Mapping |
|---|---|---|---|---|---|---|
| Sword | One-Handed Sword | yes | yes | yes | yes | Direct |
| Two-Hand Sword | Two-Handed Sword | no | no | no | no | Direct |
| Halberd | Halberd | no | yes | yes | no | Direct |
| Katana | Katana | no | no | yes | no | Direct |
| Mage | Staff | yes | yes | yes | no | **Unconfirmed**: could be Magic Device (nothing allowed) |
| Marksman | Bow | no | yes | no | no | **Unconfirmed**: could be Bowgun (all three allowed) |

- Mage is mapped to Staff because its weapon art is a rod topped with an orb.
- Marksman is mapped to Bow because its art and animation are a drawn bowstring.
- No class combines two Toram categories.
- Dual Sword is a Sword-only dual-wield setup, not an ordinary sub-weapon.

## Differences from Toram

The project has only knuckles, arrows, daggers and Dual Sword. Toram's other sub
equipment (shields and so on) is not modelled. A class with no compatible
sub-weapon gets `none`: no sub skill, no MP Recovery toggle, unmodified autos.

## Verification status

- **Not verified against Coryn Club.** The [stat simulator](https://coryn.club/statting_simulator.php)
  page, as fetched, showed no compatibility rules. Check its dropdowns in a browser.
- [NamuWiki: Toram equipment](https://en.namu.wiki/w/%ED%86%A0%EB%9E%8C%20%EC%98%A8%EB%9D%BC%EC%9D%B8/%EC%9E%A5%EB%B9%84)
  (community wiki, read in translation) broadly agrees for One-Handed Sword,
  Two-Handed Sword, bowgun, staff, magic device and knuckles.
- It disagrees or is unclear in places: it suggests Bow can also use a dagger in
  some builds, and its halberd and katana entries are ambiguous.
