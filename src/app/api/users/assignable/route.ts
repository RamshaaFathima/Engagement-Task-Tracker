import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    await requireAuth();

    const users = await prisma.user.findMany({
      where: { is_active: true },
      select: { id: true, full_name: true, username: true, role: true },
      orderBy: { full_name: "asc" },
    });

    return NextResponse.json({ data: users });
  } catch (err) {
    return handleApiError(err);
  }
}
