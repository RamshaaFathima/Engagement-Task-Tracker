import { z } from "zod";

export const createUserSchema = z.object({
  full_name: z.string().min(1, "Full name is required").max(255),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(50)
    .regex(/^[a-z0-9_]+$/, "Username can only contain lowercase letters, numbers, and underscores"),
});

export const updateUserSchema = z.object({
  full_name: z.string().min(1).max(255).optional(),
  is_active: z.boolean().optional(),
  new_password: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[0-9]/)
    .optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
