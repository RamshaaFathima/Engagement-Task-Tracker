import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { createSubtaskSchema } from "@/lib/validations/task";

export async function GET(
  req: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    await requireAuth();

    const subtasks = await prisma.subtask.findMany({
      where: { task_id: params.taskId, is_archived: false },
      include: {
        creator: { select: { full_name: true, username: true } },
        updater: { select: { full_name: true, username: true } },
      },
      orderBy: { created_at: "asc" },
    });

    return NextResponse.json({ data: subtasks });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:create");

    const body = await req.json();
    const data = createSubtaskSchema.parse(body);

    const subtask = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const task = await tx.task.findUnique({ where: { id: params.taskId } });
      if (!task) throw new AppError("Task not found", 404);

      const s = await tx.subtask.create({
        data: {
          ...data,
          task_id: params.taskId,
          due_date: data.due_date ? new Date(data.due_date) : null,
          created_by: user.id,
          updated_by: user.id,
        },
        include: {
          creator: { select: { full_name: true, username: true } },
        },
      });

      await logActivity({
        tx,
        userId: user.id,
        actionType: "SUBTASK_CREATED",
        entityType: "SUBTASK",
        entityId: s.id,
        description: `Subtask "${s.title}" created`,
        metadata: { task_id: params.taskId, title: s.title },
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown",
        userAgent: req.headers.get("user-agent") ?? "unknown",
      });

      return s;
    });

    return NextResponse.json({ data: subtask }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
