# Emberwright

Emberwright plans spells for the **Crucible** game system and the **Ember** setting. It comes in two parts:

- A web planner at [emberwright.greywolfgames.net](https://emberwright.greywolfgames.net).
- A Foundry VTT module (`emberwright`) that imports spellbooks from the planner, keeps them on the actor, and casts the saved spells.

Published by [Greywolf Games](https://greywolfgames.net) under the MIT license.

## User guide

The [Emberwright User Guide](docs/USER-GUIDE.md) walks through the web planner and the Foundry module step by step, with screenshots: loading a hero, composing spells, managing the spellbook, importing it into Foundry, and the native Hero sheet, Cast Spell window, and Command Dock integrations.

## Screenshots

The screenshots use generic test heroes.

![The planner's load screen: drop a character export, choose a file, or try the sample caster](docs/images/01-planner-load.png)

![Compose view with Flame Arrow and the Moderate defense preset selected](docs/images/03-planner-compose.png)

![The Hero sheet Spells tab with the Emberwright Spellbook section](docs/images/05-foundry-sheet-spellbook.png)

## Web planner

1. Load a Foundry actor JSON export or an Ember Character Builder JSON file. You can drop the file on the page or use the file picker.
2. Pick a rune, a gesture, and optionally an inflection. The lists only show what the loaded character knows.
3. Optionally pick a target defense (Low, Moderate, High, or a custom DC) to see the odds for each outcome.
4. Read the Spell Entry card: Action, Focus, and Heroism costs, range, damage or healing, the defense it targets, and a short description.
5. Save spells to a spellbook, compare two or three of them side by side, and export the book as an `.emberwright.json` file.

The planner is a static page with no backend. Character data stays in your browser, saved in `localStorage` for each character.

## Foundry VTT module

See the [User Guide](docs/USER-GUIDE.md) for a full walkthrough.

Requires Foundry VTT 14.371 or later and the Crucible system 0.12.0 or later.

### Install

1. In Foundry, go to **Add-on Modules** and click **Install Module**.
2. Paste this manifest URL into the field at the bottom:

   ```
   https://github.com/TravelingTheCosmere/emberwright/releases/latest/download/module.json
   ```

3. Click **Install**, then enable **Emberwright** in your Crucible world under **Manage Modules**.

To install by hand, download `emberwright.zip` from the [latest release](https://github.com/TravelingTheCosmere/emberwright/releases/latest) and unzip it into `Data/modules/emberwright`, so that `module.json` is directly inside that folder.

### Use

- **Import Spellbook** in the Actors sidebar header reads an `.emberwright.json` file. It matches the actor by id first, then by name, and asks before writing anything.
- **Hero Sheet Spellbook:** saved spells appear in a native **Spellbook** section on the Hero sheet's **Spells** tab (between Metamagic Inflections and Iconic Spells) with runtime rune icons, compact cost/range/effect/defense tags, a **Cast** button, and a drag handle. The standalone Spellbook window also remains available from the actor sheet header.
- **Cast Window strip and live readout:** Crucible's Cast Spell dialog shows a **Saved Spells** strip above the component dropdowns (click a spell to populate Rune, Gesture, and Inflection) and a compact **Live Readout** below them showing Cost, Range, Effect, Target/Defense, and 3d8 odds against a Moderate defense for the character's level. Crucible's own Cast Spell button and roll flow stay untouched.
- **Drag to macro bar or Command Dock:** drag any saved spell from the Hero sheet Spellbook (or standalone Spellbook) onto Foundry's hotbar or Command Dock's shortcut slots and macro bar.
- **Client settings:** both native integrations can be toggled independently in **Configure Settings** (`castWindowIntegration` and `sheetSpellbookIntegration`, both enabled by default).
- **Export Spellbook** writes the actor's spells back to an `.emberwright.json` file.
- If ember-crucible-toolkit 0.2.0 saved spell favorites on an actor, Emberwright copies them into the spellbook once.

Saved spells are stored on the actor in `emberwright` flags.

## Troubleshooting

**Cast stays disabled with "A viewed Scene is required to acquire targets for this action".** Crucible needs a viewed Scene to pick targets for any action that isn't self-targeted or untargeted, and composed spells are included. The Cast button stays disabled while this browser has no ready canvas. This happens when the Foundry client setting that disables the game canvas is turned on, or when no Scene is being viewed. To fix it, open Game Settings, then Configure Settings, turn off "Disable Game Canvas" if it is on, and reload. Then view a Scene that has the caster's token and cast again. Self-only spells such as Ward and Aspect don't need a Scene.

## Content and compatibility notes

The planner lists only runes, gestures, and inflections that the loaded character knows. The repository does not include Crucible, Ember, or Foundry art or rules text.

The shared engine is in `packages/engine`. Its compose math, catalog lookup, and casting follow the Spellcraft Composer in [ember-crucible-toolkit](https://github.com/TravelingTheCosmere/ember-crucible-toolkit) 0.2.0, but Emberwright does not depend on that module.

## Development

```
npm run lint
npm test
npm run package
npm run build:web
npm run serve:web
```

`npm run serve:web` serves the built planner at `http://127.0.0.1:4173`. For a static host, the build output is `web/dist` and the build command is `npm run build:web`.

See [CHANGELOG.md](CHANGELOG.md) for release notes and [CONTRIBUTING.md](CONTRIBUTING.md) for bug reports.

## License

MIT. Copyright (c) 2026 Greywolf Games. See [LICENSE](LICENSE).
