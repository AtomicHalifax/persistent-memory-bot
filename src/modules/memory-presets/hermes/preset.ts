import "server-only";
import { userProfile } from "@bettermemory/core";
import { hermes } from "@bettermemory/core/hermes";
import type { MemoryPreset } from "~/modules/memory-presets/types";

// Hermes's own user file is bot scope and cannot be replaced, so owner facts go in a group USER.md beside it.
export const hermesPreset: MemoryPreset = {
  id: "hermes",
  // Hermes's session search reads transcripts of other sessions, by word only. Our own search ranks every chat together, so
  // `recall_chat` replaces it.
  plugins: [
    hermes.soulFile(),
    hermes.memoryGuidance(),
    hermes.memoryFile(),
    hermes.userFile(),
    hermes.memoryTool(),
    userProfile({ scope: "group", path: "USER.md" }),
  ],
  prompt:
    "Facts about your owner go in USER.md through `update_user_profile`, which all of your owner's bots share. The `memory` tool's `user` target is only for notes about how you in particular work with your owner.",
};
