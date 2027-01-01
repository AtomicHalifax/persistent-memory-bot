import { z } from "zod";

/** A name the owner gives a chat. */
export const chatTitleInput = z
  .string()
  .trim()
  .min(1, "Enter a name")
  .max(80, "Use 80 characters or fewer");
