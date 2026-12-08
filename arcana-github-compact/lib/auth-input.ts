import { z } from "zod";
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(32)
  .regex(/^[a-z0-9][a-z0-9_.-]*$/);
export const loginSchema = z.object({
  username: usernameSchema,
  code: z.string().min(1).max(128),
});
export const setupSchema = z
  .object({
    setupKey: z.string().min(16).max(256),
    users: z
      .array(
        z.object({
          username: usernameSchema,
          code: z.string().min(12).max(128),
        }),
      )
      .length(2),
  })
  .refine((data) => data.users[0].username !== data.users[1].username);
