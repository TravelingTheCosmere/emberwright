import { MODULE_ID } from "./const.mjs";
import { castSavedSpell } from "./spellbook-app.mjs";
import { resolveRuneIconPath } from "./native-helpers.mjs";

export function spellMacroCommand({ actorId, spellId }) {
  return `game.modules.get(${JSON.stringify(MODULE_ID)})?.api?.castSavedSpell?.(${JSON.stringify({ actorId, spellId })});`;
}

export function parseSpellDrag(data) {
  if (!data || typeof data !== "object") return null;
  if (data.type !== "emberwright.spell" && data.kind !== "emberwright.spell") return null;
  if (!data.actorId || !data.spellId) return null;
  return {
    actorId: data.actorId,
    spellId: data.spellId,
    name: data.name || data.spellId,
    img: typeof data.img === "string" && data.img.trim() ? data.img.trim() : ""
  };
}

export function registerHotbarDrop() {
  Hooks.on("hotbarDrop", async (_bar, data, slot) => {
    const payload = parseSpellDrag(data);
    if (!payload) return;
    const actor = game.actors.get(payload.actorId);
    const runeId = payload.spellId.split(".")[0] || "";
    const img = payload.img || resolveRuneIconPath(runeId, { actor }) || "icons/svg/dice-target.svg";
    const macro = await Macro.create({
      name: payload.name,
      type: "script",
      img,
      command: spellMacroCommand(payload),
      flags: { [MODULE_ID]: { actorId: payload.actorId, spellId: payload.spellId } }
    });
    if (macro) await game.user.assignHotbarMacro(macro, slot);
    return false;
  });
}

export { castSavedSpell };
