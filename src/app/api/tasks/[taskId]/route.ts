import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { snapshotBeforeEdit } from "@/lib/version-history";
import { updateTaskSchema } from "@/lib/validations/task";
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

export async function GET(
  req: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    await requireAuth();

    const task = await prisma.task.findUnique({
      where: { id: params.taskId },
      include: TASK_INCLUDE,
    });

    if (!task) throw new AppError("Task not found", 404);

    return NextResponse.json({ data: task });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:edit");

    const body = await req.json();
    const data = updateTaskSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
    const ua = req.headers.get("user-agent") ?? "unknown";

    let notifyUserId: string | null = null

    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const current = await tx.task.findUnique({
        where: { id: params.taskId, is_archived: false },
      });
      if (!current) throw new AppError("Task not found", 404);

      await snapshotBeforeEdit(
        tx,
        "TASK",
        params.taskId,
        current as unknown as Record<string, unknown>,
        user.id,
        `Updated by ${user.username}`
      );

      const newAssignedTo = "assigned_to" in data ? data.assigned_to : current.assigned_to;
      const newScheduledTime = "scheduled_time" in data
        ? (data.scheduled_time ? new Date(data.scheduled_time) : null)
        : current.scheduled_time;
      const newReminderMinutes = "reminder_minutes" in data ? data.reminder_minutes : current.reminder_minutes;
      const newDueDate = "due_date" in data
        ? (data.due_date ? new Date(data.due_date) : null)
        : current.due_date;
      const newStatus = data.status ?? current.status;

      // Cancel pending reminders if assignment, schedule, or completion state changed
      const assigneeChanged = "assigned_to" in data && data.assigned_to !== current.assigned_to;
      const scheduleChanged = "scheduled_time" in data || "reminder_minutes" in data;
      const beingCompleted = newStatus === "COMPLETED" && current.status !== "COMPLETED";

      if (assigneeChanged || scheduleChanged || beingCompleted) {
        await cancelTaskReminders(tx, params.taskId);
      }

      const t = await tx.task.update({
        where: { id: params.taskId },
        data: {
          ...("title" in data && { title: data.title }),
          ...("description" in data && { description: data.description }),
          ...("status" in data && { status: data.status }),
          ...("priority" in data && { priority: data.priority }),
          due_date: newDueDate,
          assigned_to: newAssignedTo ?? null,
          scheduled_time: newScheduledTime ?? null,
          reminder_minutes: newReminderMinutes ?? null,
          updated_by: user.id,
        },
        include: TASK_INCLUDE,
      });

      if (assigneeChanged && newAssignedTo) notifyUserId = newAssignedTo

      // Re-create reminder if we have all required fields and task is not completed
      if (!beingCompleted && newAssignedTo && newScheduledTime && newReminderMinutes &&
          (assigneeChanged || scheduleChanged)) {
        await createTaskReminder(
          tx,
          params.taskId,
          newAssignedTo,
          newScheduledTime,
          newReminderMinutes
        );
      }

      let actionType = "TASK_UPDATED";
      if (data.status && data.status !== current.status) actionType = "TASK_STATUS_CHANGED";
      else if (data.priority && data.priority !== current.priority) actionType = "TASK_PRIORITY_CHANGED";

      await logActivity({
        tx,
        userId: user.id,
        actionType,
        entityType: "TASK",
        entityId: params.taskId,
        description: `Task "${t.title}" updated`,
        metadata: data,
        ipAddress: ip,
        userAgent: ua,
      });

      return t;
    });

    // Notify new assignee via WhatsApp when assignee changes (best-effort)
    if (notifyUserId) {
      notifyAssigned(notifyUserId, updated.title, updated.heading.title, updated.due_date ?? null).catch(() => {})
    }

    return NextResponse.json({ data: updated });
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

export async function DELETE(
  req: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:delete");

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const task = await tx.task.findUnique({
        where: { id: params.taskId },
      });
      if (!task) throw new AppError("Task not found", 404);

      await cancelTaskReminders(tx, params.taskId);

      await tx.task.update({
        where: { id: params.taskId },
        data: { is_archived: true, updated_by: user.id },
      });

      await logActivity({
        tx,
        userId: user.id,
        actionType: "TASK_ARCHIVED",
        entityType: "TASK",
        entityId: params.taskId,
        description: `Task "${task.title}" archived`,
        ipAddress: ip,
      });
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
