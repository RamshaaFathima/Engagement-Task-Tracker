import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError, AppError } from "@/lib/errors";
import { restoreVersion } from "@/lib/version-history";


export async function GET(
  req: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:history:view");

    const versions = await prisma.taskVersionHistory.findMany({
      where: { entity_type: "TASK", entity_id: params.taskId },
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
  { params }: { params: { taskId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "task:history:restore");

    const body = await req.json();
    const { version_id } = body;

    if (!version_id) throw new AppError("version_id is required", 422);

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await restoreVersion(tx, "TASK", params.taskId, version_id, user.id);
    });

    const task = await prisma.task.findUnique({
      where: { id: params.taskId },
      include: {
        heading: { select: { id: true, title: true } },
        creator: { select: { full_name: true, username: true } },
        updater: { select: { full_name: true, username: true } },
        subtasks: { where: { is_archived: false } },
      },
    });

    return NextResponse.json({ data: task });
  } catch (err) {
    return handleApiError(err);
  }
}
