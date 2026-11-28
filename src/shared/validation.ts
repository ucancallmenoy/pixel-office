import { z } from "zod";
import { CHARACTER_COUNT } from "./characters";

export const usernameSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_]{3,16}$/, "Username must be 3-16 letters, numbers or underscores");

export const credentialsSchema = z.object({
  username: usernameSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be 72 characters or fewer"),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(16),
  password: z.string().min(1).max(72),
});

export const characterSchema = z.object({
  character: z.number().int().min(0).max(CHARACTER_COUNT - 1),
});