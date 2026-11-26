import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError, AppError } from "@/lib/errors";
import { restoreVersion } from "@/lib/version-history";


export async function GET(
  req: NextRequest,
  { params }: { params: { subtaskId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:history:view");

    const versions = await prisma.taskVersionHistory.findMany({
      where: { entity_type: "SUBTASK", entity_id: params.subtaskId },
      include: {
        changer: { select: { full_name: true, username: true, role: true } },
      },
      orderBy: { version_number: "desc" },
      take: 5,
    });

    return NextResponse.json({ data: versions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { subtaskId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:history:restore");

    const body = await req.json();
    const { version_id, task_id } = body;

    if (!version_id) throw new AppError("version_id is required", 422);
    if (!task_id) throw new AppError("task_id is required", 422);

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await restoreVersion(tx, "SUBTASK", params.subtaskId, version_id, user.id);
    });

    const subtask = await prisma.subtask.findUnique({
      where: { id: params.subtaskId },
      include: {
        creator: { select: { full_name: true, username: true } },
        updater: { select: { full_name: true, username: true } },
      },
    });

    return NextResponse.json({ data: subtask });
  } catch (err) {
    return handleApiError(err);
  }
}
