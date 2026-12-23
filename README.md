# Emberwright

Spell and rune planner for the **Crucible** game system and the **Ember** setting.

Emberwright has two parts:

1. A static web planner for [emberwright.greywolfgames.net](https://emberwright.greywolfgames.net)
2. A Foundry VTT v14 module (`emberwright`) that imports those spellbooks and casts saved spells

Published by [Greywolf Games](https://greywolfgames.net). MIT licensed.

The shared compose engine lives in `packages/engine`. Both the web page and the Foundry module use it. Compose math, catalog lookup, and casting follow the Spellcraft Composer from [ember-crucible-toolkit](https://github.com/TravelingTheCosmere/ember-crucible-toolkit) v0.2.0. Emberwright does not depend on that toolkit.

Character data always comes from the loaded hero. The planner lists only the runes, gestures, and inflections that character knows, plus runesmith rune items when present. It does not ship a hard-coded rune list or sample characters.

This repository does not bundle Crucible, Ember, or Foundry proprietary art or rules text.

## Web planner

The page is static. There is no backend. Character files stay in the browser and are saved to `localStorage` per character. The footer shows the package version as `Beta 0.x.y`.

1. Load a Foundry actor JSON export or an Ember Character Builder JSON file by drag-and-drop or the file picker.
2. Combine the character's known runes, gestures, and inflections.
3. Read the live preview of action cost, Focus cost, range, damage, and target DC.
4. Compare combinations side by side.
5. Save spells to a named spellbook.
6. Export the spellbook as an `.emberwright.json` file.

### Run locally

```
npm run build:web
npm run serve:web
```

Open `http://127.0.0.1:4173`.

Cloudflare Pages output is `web/dist`. Build command: `npm run build:web`. This repository does not deploy the site.

## Foundry VTT module

Requires Foundry VTT 14.371 or later and Crucible 0.12.0.

### Install

1. In Foundry, open **Add-on Modules → Install Module**.
2. Paste the manifest URL:

```
https://github.com/TravelingTheCosmere/emberwright/releases/latest/download/module.json
```

3. Enable **Emberwright** in a Crucible world.

Manual install: unzip `emberwright.zip` into `Data/modules/emberwright` so `module.json` sits in that folder.

### Use

- Import an `.emberwright.json` file from the Actors sidebar. The module matches by actor id, then by name, and asks you to confirm before writing.
- Saved spells are stored on the actor in flags under `emberwright`.
- Owners and the GM can open the Spellbook window from the actor sheet. **Cast** goes through Crucible's composed spell action so the chat card matches a native cast.
- Drag a saved spell onto the macro bar.
- Export the actor's spellbook back to `.emberwright.json`.
- If ember-crucible-toolkit v0.2.0 stored spell favorites on the actor, Emberwright reads those flags once and copies them into the spellbook.

## Development

```
npm run lint
npm test
npm run package
npm run build:web
```

Tests cover engine math, character parsing, spellbook file round-trip, actor matching, permissions, toolkit favorite migration, the module manifest, and packaging.

## License

MIT. Copyright (c) 2026 Greywolf Games. See `LICENSE`.
