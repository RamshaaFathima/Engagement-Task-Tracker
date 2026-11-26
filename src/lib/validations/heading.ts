import { z } from "zod";

export const createHeadingSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  description: z.string().max(2000).optional().nullable(),
  display_order: z.number().int().min(0).default(0),
});

export const updateHeadingSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional().nullable(),
  display_order: z.number().int().min(0).optional(),
  is_archived: z.boolean().optional(),
});

export type CreateHeadingInput = z.infer<typeof createHeadingSchema>;
export type UpdateHeadingInput = z.infer<typeof updateHeadingSchema>;
