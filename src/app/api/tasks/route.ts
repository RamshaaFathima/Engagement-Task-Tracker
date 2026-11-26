import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { createTaskSchema } from "@/lib/validations/task";

export async function GET(req: NextRequest) {
  try {
    await requireAuth();
    const { searchParams } = new URL(req.url);

    const headingId = searchParams.get("heading_id");
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "50");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { is_archived: false };
    if (headingId) where.heading_id = headingId;
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (search) where.title = { contains: search, mode: "insensitive" };

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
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
        orderBy: { created_at: "asc" },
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
          ...data,
          due_date: data.due_date ? new Date(data.due_date) : null,
          created_by: user.id,
          updated_by: user.id,
        },
        include: {
          heading: { select: { id: true, title: true } },
          creator: { select: { full_name: true, username: true } },
          subtasks: { where: { is_archived: false } },
        },
      });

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

    return NextResponse.json({ data: task }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
