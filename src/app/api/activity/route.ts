import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { handleApiError } from "@/lib/errors";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "20");
    const skip = (page - 1) * limit;
    const userId = searchParams.get("user_id");
    const actionType = searchParams.get("action_type");
    const entityType = searchParams.get("entity_type");
    const dateFrom = searchParams.get("date_from");
    const dateTo = searchParams.get("date_to");
    const search = searchParams.get("search");

    const where: Record<string, unknown> = {};

    // Admin can only see their own logs
    if (user.role === "ADMIN") {
      where.user_id = user.id;
    } else {
      // Superadmin can filter by user
      if (userId) where.user_id = userId;
    }

    if (actionType) where.action_type = actionType;
    if (entityType) where.entity_type = entityType;
    if (dateFrom || dateTo) {
      where.created_at = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo + "T23:59:59Z") } : {}),
      };
    }
    if (search) {
      where.description = { contains: search, mode: "insensitive" };
    }

    const [logs, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        include: {
          user: {
            select: { full_name: true, username: true, role: true },
          },
        },
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
      }),
      prisma.activityLog.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    return NextResponse.json({ logs, total, page, totalPages });
  } catch (err) {
    return handleApiError(err);
  }
}
