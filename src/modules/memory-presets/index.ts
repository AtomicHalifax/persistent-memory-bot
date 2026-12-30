import "server-only";
import type { MemoryPreset } from "~/modules/memory-presets/types";
import { hermesPreset } from "~/modules/memory-presets/hermes/preset";

const memoryPresets: readonly [MemoryPreset, ...MemoryPreset[]] = [
  hermesPreset,
];

export const [memoryPreset] = memoryPresets;
