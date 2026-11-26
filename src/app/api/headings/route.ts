import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { createHeadingSchema } from "@/lib/validations/heading";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const includeArchived = searchParams.get("archived") === "true";

    const headings = await prisma.heading.findMany({
      where: { is_archived: includeArchived ? undefined : false },
      include: {
        creator: { select: { full_name: true, username: true } },
        _count: { select: { tasks: { where: { is_archived: false } } } },
      },
      orderBy: { display_order: "asc" },
    });

    return NextResponse.json({ data: headings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "heading:manage");

    const body = await req.json();
    const data = createHeadingSchema.parse(body);

    const heading = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const h = await tx.heading.create({
        data: {
          ...data,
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
        actionType: "HEADING_CREATED",
        entityType: "HEADING",
        entityId: h.id,
        description: `Heading "${h.title}" created`,
        metadata: { title: h.title },
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown",
        userAgent: req.headers.get("user-agent") ?? "unknown",
      });

      return h;
    });

    return NextResponse.json({ data: heading }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
