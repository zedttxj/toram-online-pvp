# Main menu and MMORPG interface redesign

Design proposal for [issue #69](https://github.com/zedttxj/toram-online-pvp/issues/69).

**Status:** proposal awaiting review. Nothing in the game has changed. The images are HTML/CSS mockups, not screenshots of the game.

## 1. Current interface

Based on reading `src/scenes` and `src/ui` at `9d333f0`. The game was not run for this audit.

Flow: `Boot → Title → Loadout → Battle → Result`, with Customize and Practice reached from Loadout.

| # | Problem | Evidence |
|---|---|---|
| 1 | There is no main menu. Any tap or Enter on the title goes straight to Loadout. | `TitleScene` |
| 2 | Loadout does everything on one screen: class, sub-weapon, opponent, six combo cells, arena, and links to six other places. Nothing shows what to do first. | `LoadoutScene` |
| 3 | The player's own character is never the focus. The title shows six default class looks in a row; Loadout shows small portraits. | `TitleScene`, `LoadoutScene` |
| 4 | Fixed 1024×768 canvas scaled to fit. On a 390×844 phone the scale is 0.38: 13 px text shows at about 5 px and a 38 px button at about 14.5 px, and the canvas covers only 35% of the height. On 844×390 it is 0.51 (6.6 px and 19 px) and covers 62% of the width. | `main.ts` |
| 5 | Buttons have no hover or keyboard focus state, and menus cannot be navigated with arrow keys. | `ui/widgets.ts` |
| 6 | Modals close only by their CLOSE button, except Esc while rebinding a key. | `openModal`, `keysModal.ts` |
| 7 | Dense small text: 11 px tag legend, 12 px skill descriptions in two columns. | `comboModal.ts`, `skillsModal.ts` |
| 8 | No way back to the title. | `LoadoutScene`, `ResultScene` |
| 9 | Class, sub-weapon, opponent, combos and arena are forgotten on reload. Looks, keys, hotbars, auto attack and wins are saved. | `core/session.ts` |

Worth keeping: the cut-corner gold-trimmed panel, the serif headings, class colours, and buttons that say why a sub-weapon is unavailable.

## 2. References

| Game | What it does | What we take |
|---|---|---|
| [Toram Online](https://toramonlineatg.wordpress.com/user-interface-guide/) (fan guide) | Menu groups Character (stats, skills, equipment with avatar preview), Items, Map and Settings. Back and close sit in the top corners. | Group by what the player is editing. Back in a fixed corner. |
| [PSO2](https://www.bumped.org/psublog/beginners-guide-to-pso2/main-menu-overiew/) (fan guide, original PSO2) | Bottom menu with tabs such as Inventory, Equip, Community, My Data, Quest and System. | A bottom dock (concept B). |
| [FFXIV](https://ffxiv.consolegameswiki.com/wiki/User_interface) (wiki) | Main menu categories Character, Duty, Logs, Travel, Party, Social, System. HUD layout is editable. | A few stable categories, with detail one level down. |
| [Genshin Impact](https://genshin-impact.fandom.com/wiki/Paimon_Menu) (wiki) | Profile block, a list of destinations, and a side bar for back, settings and quit. | Identity, destinations and system actions in separate zones. |
| [Black Desert](https://www.invenglobal.com/blackdesertonline/articles/8038/bdo-kr-patch-notes-april-17th-combat-ui-and-exploration-ui-mode-added) (patch notes) | Separate combat and exploration UI modes. | Show less during combat than in menus. |

These are text sources. I did not view the games' screens, and the Black Desert source covers UI modes only, not its menu.

## 3. Visual direction: "dojo hall"

- **Scene:** the chosen arena behind the player's character on a platform. The mockups use a drawn stand-in for the Shrine; the game would use its own backdrops.
- **Panels:** cut corners and a thin gold edge, as today. No further ornament.
- **Class identity:** the class colour marks the selected item and can tint class details.
- **Type:** Georgia for headings and buttons, a sans-serif for body text. Body 13 px or more, 11 px only for secondary labels.
- **Colour:** ink `#0d0c18`, panel `#17152a`, raised `#252242`, selected `#4b3f86`, primary `#9a5a22`, gold `#d9b56a` / `#ffe3a0`, text `#f3efff`, muted `#bdb8d4`. Muted on panel is 9.3:1 and text on raised 13.4:1.
- **State is never colour alone:** selected adds a bar or thicker border, ON/OFF is written, disabled states the reason.

## 4. Main menu concepts

### A. Dojo Hall (recommended)

Navigation rail on the left, character in the centre, combos and next opponent on the right, one large Enter Battle button.

![Concept A, 1024×768](mockups/shots/a-classic.png)

### B. Arena Stage

Character gets most of the screen. Five entries sit in a bottom dock with Battle in the middle.

![Concept B, 1024×768](mockups/shots/b-classic.png)

| | A | B |
|---|---|---|
| Character presence | Strong | Strongest |
| Sections visible at once | All | Appearance and Practice move inside other screens |
| One-handed phone use | Stacked grid of buttons | Dock suits thumbs |
| Room for more features | Rail has space | Dock is full at five |

A is recommended because it shows every planned section and can grow. B's dock could still be used for A's phone portrait layout.

## 5. Navigation

```
Title
└─ Hub
   ├─ Battle       opponent class and sub-weapon, arena, Practice, Fight
   ├─ Character    class, stats, → Appearance
   ├─ Equipment    sub-weapon, → Appearance (cosmetic wear)
   ├─ Skills       Skill list | Combos | Hotbar
   ├─ Appearance   the current Customize screen
   └─ Settings     Controls | Gameplay (auto attack)
```

- Every screen is at most two steps from the hub. Back (Esc) goes up one level.
- Arrows move focus, Enter selects. Existing shortcuts stay.
- "Enter Battle" on the hub starts with the shown opponent, so a rematch setup needs no extra step.
- The game has no items or progression system, so there is no inventory or progression screen. Equipment shows only what exists. These can be added as new hub entries later.

Where each current function goes:

| Today | Proposed |
|---|---|
| Loadout: class | Character |
| Loadout: sub-weapon | Equipment |
| Loadout: opponent | Battle |
| Loadout: arena | Hub header and Battle |
| Loadout: Controls | Settings → Controls |
| Loadout: Appearance | Hub → Appearance |
| Loadout: Available Skills, Combo Manager, Hotbar, combo grid | Skills tabs; active combos also on the hub |
| Loadout: Practice (P), Fight (Enter) | Hub and Battle, same keys |
| Result: Rematch (Enter/R), Change Loadout (M) | Same; M goes to the hub |
| Practice: Reset (Backspace), Exit (Esc) | Same; Exit returns to the hub |
| Auto attack (G, AUTO button in battle) | Unchanged, also in Settings |

## 6. Screens

| Character | Equipment |
|---|---|
| ![Character](mockups/shots/character-classic.png) | ![Equipment](mockups/shots/equipment-classic.png) |

| Skills | Battle |
|---|---|
| ![Skills](mockups/shots/skills-classic.png) | ![Battle](mockups/shots/battle-classic.png) |

![Settings](mockups/shots/settings-classic.png)

Not mocked: Combos and Hotbar tabs, Appearance, Title and Result. They would reuse the components below. Combos keeps its current rules and controls (6 combos, CP budget, tags, ON/OFF, delete).

## 7. Shared components

![Components](mockups/shots/kit-classic.png)

| Component | States and rules |
|---|---|
| Button | primary, normal, selected, focus, disabled with reason. At least 44 px tall on desktop. |
| Tabs | One selected, marked with a bar. |
| Panel | Title, divider, body. |
| Item card | Icon, name, one detail line; normal, selected, unavailable. |
| Tooltip | On hover, focus or long press. Never the only place for essential text. |
| Confirmation dialog | For deleting a combo and restoring defaults. Safe choice focused. |
| Character stage | Backdrop, rig, name plate. Used by hub, Character, Equipment, Appearance. |

## 8. Character presentation

The rigs are side-view and use battle poses. For the hub:

1. **First:** the player's saved look at large scale with a slow idle (breathing, cloth sway).
2. **Next:** one "menu pose" per class, for example katana at rest in the sheath or staff planted.
3. **Later:** a short transition when the class changes, and camera shifts between sections.

The mockup art is cut from `docs/rendering/model/customization.png` and enlarged, so it looks softer than a live rig would, and its look differs from the default katana.

## 9. Responsive layout

| Size | Layout A |
|---|---|
| 1280×720 and 1024×768 | Three columns |
| 844×390 (phone landscape) | Narrower rail, secondary text and combo panel hidden |
| 390×844 (phone portrait) | Character on top, opponent, Enter Battle, two-column buttons |

| Phone landscape | Phone portrait |
|---|---|
| ![A landscape](mockups/shots/a-phone-landscape.png) | ![A portrait](mockups/shots/a-phone-portrait.png) |

Measured on the mockups in headless Chromium: the smallest button or card is 44 px (34 px in phone landscape), above the [24 px WCAG 2.2 minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). The smallest text is 11 px (10 px in phone landscape). That is small for games: [Xbox guidance](https://learn.microsoft.com/da-dk/gaming/accessibility/xbox-accessibility-guidelines/101) asks for larger text, so body text size should be tested on real phones.

In portrait, the Skills list scrolls when it does not fit. Not tested: real devices, browser zoom, safe-area insets, very wide screens beyond 16:9.

## 10. Technical recommendations

| Option | For | Against |
|---|---|---|
| **HTML/CSS overlay for menus** (recommended) | Real responsive layout, keyboard focus and screen-reader text; mockup CSS carries over | Two UI systems; the battle HUD stays in Phaser |
| Stay in Phaser with a resizing layout helper | One system | Layout, focus and text wrapping are all hand-built |

The open risk is drawing the live character behind HTML menus while the battle keeps its fixed 1024×768 `FIT` canvas. Build a small spike first: switch the canvas sizing per screen, or render the preview in a second canvas. Neither has been tried.

Suggested order, each step shippable:

1. UI tokens and components, keyboard focus, Esc to go back.
2. Spike for the character stage and responsive sizing.
3. Hub.
4. Character, Equipment and Battle; retire the Loadout screen.
5. Skills (reuse the logic in `core/loadout.ts`; rebuild only the views).
6. Appearance, Settings, Result, Title.

Gameplay code (`core/`, `data/`) should not need changes. Saving class, sub-weapon, combos and arena between sessions would be a small separate addition to `session.ts`, if wanted.

Testing when built: every row of the table in section 5, keyboard only and touch only, at the four sizes above, plus `npm run build`.

## 11. Decisions needed

1. Concept A or B?
2. HTML overlay or Phaser only?
3. Should class and sub-weapon choice be saved between sessions?

## Mockup files

`mockups/index.html?view=a|b|character|equipment|skills|battle|settings|kit` opens any mockup in a browser. Skill names, costs and stats in them come from the game's data at `9d333f0`; `data.js` is a snapshot. `node render.cjs` (needs Playwright) redraws `shots/`.
