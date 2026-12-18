export function readChatGuardsEnabled(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === "true";
}

/** Chat response guards are opt-in; absent or invalid values keep them disabled. */
export const CHAT_GUARDS_ENABLED = readChatGuardsEnabled(process.env.CHAT_GUARDS_ENABLED);
