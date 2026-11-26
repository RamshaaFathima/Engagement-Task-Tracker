import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { snapshotBeforeEdit } from "@/lib/version-history";
import { updateTaskSchema } from "@/lib/validations/task";


export async function GET(
  req: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    await requireAuth();

    const task = await prisma.task.findUnique({
      where: { id: params.taskId },
      include: {
        heading: { select: { id: true, title: true } },
        creator: { select: { full_name: true, username: true } },
        updater: { select: { full_name: true, username: true } },
        subtasks: {
          where: { is_archived: false },
          include: {
            creator: { select: { full_name: true, username: true } },
            updater: { select: { full_name: true, username: true } },
          },
          orderBy: { created_at: "asc" },
        },
      },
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

      const t = await tx.task.update({
        where: { id: params.taskId },
        data: {
          ...data,
          due_date: data.due_date !== undefined ? (data.due_date ? new Date(data.due_date) : null) : current.due_date,
          updated_by: user.id,
        },
        include: {
          heading: { select: { id: true, title: true } },
          creator: { select: { full_name: true, username: true } },
          updater: { select: { full_name: true, username: true } },
          subtasks: { where: { is_archived: false } },
        },
      });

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

    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err);
  }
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
