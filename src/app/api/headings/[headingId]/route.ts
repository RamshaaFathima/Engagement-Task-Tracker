import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { updateHeadingSchema } from "@/lib/validations/heading";

export async function GET(
  req: NextRequest,
  { params }: { params: { headingId: string } }
) {
  try {
    await requireAuth();

    const heading = await prisma.heading.findUnique({
      where: { id: params.headingId },
      include: {
        creator: { select: { full_name: true, username: true } },
        updater: { select: { full_name: true, username: true } },
        tasks: {
          where: { is_archived: false },
          include: {
            creator: { select: { full_name: true, username: true } },
            updater: { select: { full_name: true, username: true } },
            _count: { select: { subtasks: { where: { is_archived: false } } } },
          },
          orderBy: { created_at: "asc" },
        },
      },
    });

    if (!heading) throw new AppError("Heading not found", 404);

    return NextResponse.json({ data: heading });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { headingId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "heading:manage");

    const body = await req.json();
    const data = updateHeadingSchema.parse(body);

    const heading = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const existing = await tx.heading.findUnique({
        where: { id: params.headingId },
      });
      if (!existing) throw new AppError("Heading not found", 404);

      const updated = await tx.heading.update({
        where: { id: params.headingId },
        data: { ...data, updated_by: user.id },
      });

      const action = data.is_archived === true ? "HEADING_ARCHIVED" : "HEADING_UPDATED";
      await logActivity({
        tx,
        userId: user.id,
        actionType: action,
        entityType: "HEADING",
        entityId: updated.id,
        description: `Heading "${updated.title}" ${data.is_archived ? "archived" : "updated"}`,
        metadata: data,
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown",
      });

      return updated;
    });

    return NextResponse.json({ data: heading });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { headingId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "heading:manage");

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const heading = await tx.heading.findUnique({
        where: { id: params.headingId },
        include: { _count: { select: { tasks: { where: { is_archived: false } } } } },
      });

      if (!heading) throw new AppError("Heading not found", 404);

      if (heading._count.tasks > 0) {
        throw new AppError(
          "Cannot delete a heading with active tasks. Archive or delete all tasks first.",
          400
        );
      }

      // Soft delete
      await tx.heading.update({
        where: { id: params.headingId },
        data: { is_archived: true, updated_by: user.id },
      });

      await logActivity({
        tx,
        userId: user.id,
        actionType: "HEADING_ARCHIVED",
        entityType: "HEADING",
        entityId: params.headingId,
        description: `Heading "${heading.title}" archived`,
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown",
      });
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
