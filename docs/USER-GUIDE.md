# Emberwright User Guide

Emberwright helps you plan spells for the **Crucible** game system and the **Ember** setting, then use those spells at the table in Foundry VTT. It has two parts:

- **The web planner**, a static page that runs in your browser. Load a character, combine a rune, a gesture, and an inflection, compare the results, and export a spellbook.
- **The Foundry VTT module** (`emberwright`), which imports that spellbook onto a hero, shows the saved spells on the hero sheet and in Crucible's Cast Spell window, and casts them.

Published by [Greywolf Games](https://greywolfgames.net) under the MIT license.

## Contents

1. [Quick Start](#quick-start)
2. [Importing a Hero](#importing-a-hero)
3. [Composing Spells](#composing-spells)
4. [Managing Your Spellbook](#managing-your-spellbook)
5. [Moving a Spellbook Into and Out of Foundry](#moving-a-spellbook-into-and-out-of-foundry)
6. [Native Foundry Integrations (v0.4.0 and later)](#native-foundry-integrations-v040-and-later)
7. [Troubleshooting](#troubleshooting)

## Quick Start

### Web planner

1. Open the Emberwright web planner at [emberwright.greywolfgames.net](https://emberwright.greywolfgames.net).
2. Drop a Foundry actor export or an Ember Character Builder JSON file on the page, click **Choose character file**, or click **Try sample caster** to look around first.
3. Pick a rune and a gesture, and optionally an inflection. The **Spell Entry** card fills in as you choose.
4. Click **Save to spellbook** for each spell you want to keep.
5. Click **Export .emberwright.json** at the bottom of the spellbook to download the file you will import into Foundry.

![The planner's load screen, with the drop zone, Choose character file, and Try sample caster](images/01-planner-load.png)

The planner has no backend and no accounts. Character data stays in your browser, saved in `localStorage` for each character. Characters you loaded before appear under **Saved in this browser** on the load screen.

### Foundry VTT module

Requires Foundry VTT 14.371 or later and the Crucible system 0.12.0 or later.

1. In Foundry, open **Add-on Modules** and click **Install Module**.
2. Paste this manifest URL into the field at the bottom:

   ```
   https://github.com/TravelingTheCosmere/emberwright/releases/latest/download/module.json
   ```

3. Click **Install**, then enable **Emberwright** in your Crucible world under **Manage Modules**.

To install by hand, download `emberwright.zip` from the [latest release](https://github.com/TravelingTheCosmere/emberwright/releases/latest) and unzip it into `Data/modules/emberwright`, so that `module.json` sits directly inside that folder.

Once the module is on, import your spellbook as described in [Moving a Spellbook Into and Out of Foundry](#moving-a-spellbook-into-and-out-of-foundry).

## Importing a Hero

The planner reads two kinds of files:

- A **Foundry VTT actor export** (the JSON file Foundry saves when you export an actor).
- An **Ember Character Builder JSON file**.

Drop the file on the drop zone or use **Choose character file**. After it loads, the character bar shows the hero's name and how many runes, gestures, and inflections the hero knows. **Change character** takes you back to the load screen to pick a different hero.

![The planner after a hero is loaded: the character bar, the Compose lists limited to what the hero knows, and an empty Spell Entry card](images/02-planner-loaded.png)

The Compose lists only show components the loaded hero knows, so you can't build a spell the hero couldn't cast. If a file isn't valid JSON, or isn't a character file Emberwright recognizes, the planner shows a short error instead of loading it.

## Composing Spells

Build a spell in four steps on the left, and read the result on the **Spell Entry** card on the right.

1. **Rune.** Sets the element, the damage type, the targeted defense, and the ability the spell scales with. For example, Flame is searing fire that targets Health against Reflex and scales with Intellect.
2. **Gesture.** Sets how the spell is delivered: its range, shape, and base Action and Focus costs. Each gesture shows a short note, such as "Single-target ranged projectile up to 60 ft".
3. **Inflection (optional).** A metamagic change such as Glyphspeak or Reach. Leave it on **None** for a plain spell.
4. **Target defense (optional).** Choose **Low**, **Moderate**, **High**, a **Custom** DC, or **None**.

![Flame Arrow composed with the Moderate defense preset: the Spell Entry card shows Action, Focus, Range, Damage, Defense, Target DC, and the 3d8 odds](images/03-planner-compose.png)

### The Spell Entry card

The card shows:

- **Action**, **Focus**, and **Heroism** costs.
- **Range**.
- **Damage**, or the effect instead, such as healing, a resistance granted by a Ward, or a cleanse.
- **Defense**, the defense the spell is rolled against.
- **Target DC**, the defense value you chose.
- The odds for each 3d8 outcome (critical hit, hit, miss, and critical miss) against that defense, using the hero's attack bonus.
- A short description of what the spell does.

You can rename the spell in the **Spell name** field before saving. Otherwise it keeps the generated name, such as "Flame Arrow".

### Defense presets

The Low, Moderate, and High presets are generic foe defenses scaled to the loaded hero's level. At level 1 they are Low 13, Moderate 14, and High 16, and they rise by 1 every 4 levels. Use them to compare spells against a typical easy, average, or tough target without looking up a specific creature's defenses. For a known target, type its defense into **Custom DC**. Clicking a preset again keeps it selected; **None** clears the target and hides the odds.

## Managing Your Spellbook

The **Spellbook** section at the bottom of the planner lists every spell you saved for the loaded hero.

![The spellbook with Flame Arrow and Flame Touch saved, both selected for side-by-side comparison](images/04-planner-spellbook.png)

- **Save to spellbook** adds the current spell. Saving a spell that is already in the book updates it.
- **Rename** changes a saved spell's name. The new name is kept when you click or tab away, not only when you press Enter.
- **Delete** removes a saved spell and offers **Undo**.
- **Compare.** Tick the checkbox on two or three saved spells to see them side by side, with costs, range, damage, and defense lined up.
- **Spellbook name** sets the name stored in the exported file.

Each hero keeps its own spellbook in the browser, so switching heroes switches books.

## Moving a Spellbook Into and Out of Foundry

### Export from the planner

Click **Export .emberwright.json** under the spellbook. The file is named after the hero, for example `arden-vale.emberwright.json`. It records the hero's id and name so Foundry can match it to the right actor.

### Import into Foundry

1. Open the **Actors** sidebar and click **Import Spellbook** in its header. You can also open the Spellbook window from the hero sheet and use **Import Spellbook** there.
2. Choose the `.emberwright.json` file.
3. Emberwright matches the file to an actor by id first, then by name. A confirmation dialog shows the matched actor, how it matched, the spellbook name, and the number of spells. Confirm to write the book.

Importing **replaces** the spellbook already stored on that actor, so export the actor's book first if you want to keep it. If the hero can't cast some of the spells in the file, they are still saved, but the import lists them and the spellbook marks them **Can't cast** with the reason.

Only the actor's owner or a GM can import or export a spellbook.

### Export from Foundry

Open the Spellbook window from the hero sheet header (the **Spellbook** control) and click **Export Spellbook**. This downloads the actor's current book as an `.emberwright.json` file, which you can keep as a backup or import onto another actor.

Saved spells are stored on the actor in `emberwright` flags.

## Native Foundry Integrations (v0.4.0 and later)

Since v0.4.0, Emberwright adds saved spells directly to Crucible's own screens, styled to match them.

### Hero sheet Spells tab: Spellbook section

The Hero sheet's **Spells** tab shows a **Spellbook** section between **Metamagic Inflections** and **Iconic Spells**. Each saved spell shows its rune icon, Action and Focus cost, range, effect, and targeted defense, plus a **Cast** button. A spell the hero can't cast is marked **Can't cast**.

![The Hero sheet Spells tab with the Emberwright Spellbook section listing Flame Arrow and Flame Touch](images/05-foundry-sheet-spellbook.png)

**Drag to the hotbar.** Drag a saved spell by the handle at the right end of its row onto Foundry's macro hotbar, or onto a Command Dock shortcut slot, to make a macro that casts it. Spells in the standalone Spellbook window can be dragged the same way.

The standalone Spellbook window is still available from the **Spellbook** control in the hero sheet header.

### Crucible Cast Spell window: Saved Spells strip and live readout

When you open Crucible's **Cast Spell** dialog for a hero with saved spells, Emberwright adds:

- A **Saved Spells** strip above the component dropdowns. Click a saved spell to fill in the Arcane Rune, Somatic Gesture, and Metamagic Inflection.
- A **live readout** below the dropdowns showing Cost, Range, Effect, Target/Defense, and the 3d8 hit, crit, and miss chances against the Moderate defense for the hero's level. It updates as you change the components.

![Crucible's Cast Spell window with the Saved Spells strip and the live readout](images/06-foundry-cast-window.png)

Crucible's own **Cast Spell** button and roll flow are unchanged.

### Command Dock Actions drawer (optional companion)

[Command Dock](https://github.com/TravelingTheCosmere/ember-crucible-toolkit) is a separate companion module from Greywolf Games. When Command Dock and Emberwright are both active, Command Dock's **Actions** drawer shows a **Saved Spells** group with the hero's Emberwright spells and their Action and Focus costs. Emberwright works without Command Dock.

![Command Dock's Actions drawer with a Saved Spells group listing Flame Arrow and Flame Touch](images/07-command-dock-spells.png)

### Client settings

Each player can turn the two native integrations on or off separately in **Game Settings**, then **Configure Settings**, under Emberwright:

| Setting | Key | Default | What it controls |
| --- | --- | --- | --- |
| Cast window saved spells and readout | `castWindowIntegration` | On | The Saved Spells strip and live readout in Crucible's Cast Spell dialog. |
| Hero sheet Spellbook section | `sheetSpellbookIntegration` | On | The Spellbook section on the Hero sheet's Spells tab. |

Both settings are per browser (client scope). Turning off the sheet section re-renders open Hero sheets right away.

### For module authors

Other add-ons can read and cast saved spells through `game.modules.get("emberwright").api`, which exposes `getSavedSpells`, `getSpellSummary`, `getCastReadout`, `resolveRuneIconPath`, `buildSpellDragData`, `castSavedSpell`, `openSpellbook`, `importSpellbookFile`, and `exportActorSpellbook`.

## Troubleshooting

**Cast stays disabled with "A viewed Scene is required to acquire targets for this action".** Crucible needs a viewed Scene to pick targets for any action that isn't self-targeted or untargeted, and composed spells are included. The Cast button stays disabled while this browser has no ready canvas, which happens when the "Disable Game Canvas" client setting is on or no Scene is being viewed. Open Game Settings, then Configure Settings, turn off "Disable Game Canvas" if it is on, and reload. Then view a Scene that has the caster's token and cast again. Self-only spells such as Ward and Aspect don't need a Scene.

**"No actor matched this spellbook by id or name."** The file was exported for a hero whose id and name don't match any actor in this world. Check that the hero exists in the world and that its name matches the one in the planner, then import again.

**The Spellbook section or the Cast window strip is missing.** Check that both client settings above are on, that the actor has saved spells, and that Emberwright is enabled in the world.

## Content notes

The repository and release package don't include Crucible, Ember, or Foundry art or rules text. The screenshots in this guide use generic test heroes.

---

Emberwright is published by [Greywolf Games](https://greywolfgames.net). See the [README](../README.md) and [CHANGELOG](../CHANGELOG.md) for more.
