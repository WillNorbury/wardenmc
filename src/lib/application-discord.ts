import { z } from "zod";

export const discordUsernameSchema = z
  .string()
  .trim()
  .min(2, "Discord username is required")
  .max(64, "Discord username must be 64 characters or fewer");
