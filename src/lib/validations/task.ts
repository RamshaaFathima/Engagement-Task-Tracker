import { z } from "zod";

const taskStatusValues = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "ON_HOLD"] as const;
const priorityValues = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

export const createTaskSchema = z.object({
  heading_id: z.string().uuid("Invalid heading ID"),
  title: z.string().min(1, "Title is required").max(500),
  description: z.string().max(5000).optional().nullable(),
  status: z.enum(taskStatusValues).default("NOT_STARTED"),
  priority: z.enum(priorityValues).default("MEDIUM"),
  due_date: z.string().optional().nullable(),
  assigned_to: z.string().uuid().optional().nullable(),
  scheduled_time: z.string().datetime().optional().nullable(),
  reminder_minutes: z.number().int().min(1).optional().nullable(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().max(5000).optional().nullable(),
  status: z.enum(taskStatusValues).optional(),
  priority: z.enum(priorityValues).optional(),
  due_date: z.string().optional().nullable(),
  assigned_to: z.string().uuid().optional().nullable(),
  scheduled_time: z.string().datetime().optional().nullable(),
  reminder_minutes: z.number().int().min(1).optional().nullable(),
});

export const createSubtaskSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  description: z.string().max(5000).optional().nullable(),
  status: z.enum(taskStatusValues).default("NOT_STARTED"),
  due_date: z.string().optional().nullable(),
});

export const updateSubtaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().max(5000).optional().nullable(),
  status: z.enum(taskStatusValues).optional(),
  due_date: z.string().optional().nullable(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type CreateSubtaskInput = z.infer<typeof createSubtaskSchema>;
export type UpdateSubtaskInput = z.infer<typeof updateSubtaskSchema>;
