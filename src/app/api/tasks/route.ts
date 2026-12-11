import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { createTaskSchema } from "@/lib/validations/task";
import { cancelTaskReminders, createTaskReminder } from "@/lib/reminder-manager";
import { sendWhatsApp } from "@/lib/whatsapp";

const TASK_INCLUDE = {
  heading: { select: { id: true, title: true } },
  creator: { select: { full_name: true, username: true } },
  updater: { select: { full_name: true, username: true } },
  assignee: { select: { id: true, full_name: true, username: true } },
  subtasks: {
    where: { is_archived: false },
    include: {
      creator: { select: { full_name: true, username: true } },
      updater: { select: { full_name: true, username: true } },
    },
    orderBy: { created_at: "asc" as const },
  },
};

export async function GET(req: NextRequest) {
  try {
    await requireAuth();
    const { searchParams } = new URL(req.url);

    const headingId = searchParams.get("heading_id");
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const search = searchParams.get("search");
    const assignedTo = searchParams.get("assigned_to");
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "50");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { is_archived: false };
    if (headingId) where.heading_id = headingId;
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (search) where.title = { contains: search, mode: "insensitive" };
    if (assignedTo) where.assigned_to = assignedTo;

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: TASK_INCLUDE,
        orderBy: [{ display_order: "asc" }, { created_at: "asc" }],
        skip,
        take: limit,
      }),
      prisma.task.count({ where }),
    ]);

    return NextResponse.json({ data: tasks, total, page, limit });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:create");

    const body = await req.json();
    const data = createTaskSchema.parse(body);

    const task = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const t = await tx.task.create({
        data: {
          heading_id: data.heading_id,
          title: data.title,
          description: data.description ?? null,
          status: data.status,
          priority: data.priority,
          due_date: data.due_date ? new Date(data.due_date) : null,
          assigned_to: data.assigned_to ?? null,
          scheduled_time: data.scheduled_time ? new Date(data.scheduled_time) : null,
          reminder_minutes: data.reminder_minutes ?? null,
          created_by: user.id,
          updated_by: user.id,
        },
        include: {
          ...TASK_INCLUDE,
          subtasks: { where: { is_archived: false } },
        },
      });

      // Create reminder if all required fields are present
      if (data.assigned_to && data.scheduled_time && data.reminder_minutes) {
        await createTaskReminder(
          tx,
          t.id,
          data.assigned_to,
          new Date(data.scheduled_time),
          data.reminder_minutes
        );
      }

      await logActivity({
        tx,
        userId: user.id,
        actionType: "TASK_CREATED",
        entityType: "TASK",
        entityId: t.id,
        description: `Task "${t.title}" created under "${t.heading.title}"`,
        metadata: { title: t.title, heading_id: data.heading_id },
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown",
        userAgent: req.headers.get("user-agent") ?? "unknown",
      });

      return t;
    });

    // Notify assignee via WhatsApp (best-effort, outside transaction)
    if (data.assigned_to) {
      notifyAssigned(data.assigned_to, task.title, task.heading.title, task.due_date ?? null).catch(() => {})
    }

    return NextResponse.json({ data: task }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

async function notifyAssigned(
  userId: string,
  taskTitle: string,
  headingTitle: string,
  dueDate: Date | null
) {
  const assignee = await prisma.user.findUnique({
    where: { id: userId },
    select: { phone_number: true, phone_verified: true, notifications_enabled: true },
  })
  if (!assignee?.phone_verified || !assignee.notifications_enabled || !assignee.phone_number) return

  const dueStr = dueDate
    ? `Due: ${new Date(dueDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}`
    : null
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? ""
  const lines = [
    `📋 You've been assigned a task: "${taskTitle}"`,
    `Section: ${headingTitle}`,
    ...(dueStr ? [dueStr] : []),
    ...(appUrl ? [`\nOpen: ${appUrl}/tasks`] : []),
  ]
  await sendWhatsApp(assignee.phone_number, lines.join("\n"))
}
