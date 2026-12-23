import { canManageSpellbook } from "../packages/engine/index.mjs";

export function currentUser() {
  return globalThis.game?.user ?? null;
}

export function userCanManage(actor, user = currentUser()) {
  return canManageSpellbook(actor, user);
}

export function assertCanManage(actor, user = currentUser()) {
  if (!userCanManage(actor, user)) {
    throw new Error("Only the actor owner or a GM can change this spellbook.");
  }
}
