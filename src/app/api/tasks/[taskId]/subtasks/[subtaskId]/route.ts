import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { snapshotBeforeEdit } from "@/lib/version-history";
import { updateSubtaskSchema } from "@/lib/validations/task";


export async function PATCH(
  req: NextRequest,
  { params }: { params: { taskId: string; subtaskId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:edit");

    const body = await req.json();
    const data = updateSubtaskSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
    const ua = req.headers.get("user-agent") ?? "unknown";

    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const current = await tx.subtask.findUnique({
        where: { id: params.subtaskId, task_id: params.taskId, is_archived: false },
      });
      if (!current) throw new AppError("Subtask not found", 404);

      await snapshotBeforeEdit(
        tx,
        "SUBTASK",
        params.subtaskId,
        current as unknown as Record<string, unknown>,
        user.id,
        `Updated by ${user.username}`
      );

      const s = await tx.subtask.update({
        where: { id: params.subtaskId },
        data: {
          ...data,
          due_date: data.due_date !== undefined ? (data.due_date ? new Date(data.due_date) : null) : current.due_date,
          updated_by: user.id,
        },
        include: {
          creator: { select: { full_name: true, username: true } },
          updater: { select: { full_name: true, username: true } },
        },
      });

      const actionType = data.status && data.status !== current.status
        ? "SUBTASK_STATUS_CHANGED"
        : "SUBTASK_UPDATED";

      await logActivity({
        tx,
        userId: user.id,
        actionType,
        entityType: "SUBTASK",
        entityId: params.subtaskId,
        description: `Subtask "${s.title}" updated`,
        metadata: data,
        ipAddress: ip,
        userAgent: ua,
      });

      return s;
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { taskId: string; subtaskId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:delete");

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const subtask = await tx.subtask.findUnique({
        where: { id: params.subtaskId, task_id: params.taskId },
      });
      if (!subtask) throw new AppError("Subtask not found", 404);

      await tx.subtask.update({
        where: { id: params.subtaskId },
        data: { is_archived: true, updated_by: user.id },
      });

      await logActivity({
        tx,
        userId: user.id,
        actionType: "SUBTASK_ARCHIVED",
        entityType: "SUBTASK",
        entityId: params.subtaskId,
        description: `Subtask "${subtask.title}" archived`,
        ipAddress: ip,
      });
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
