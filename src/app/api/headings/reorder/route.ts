import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError } from "@/lib/errors";
import { z } from "zod";

const reorderSchema = z.object({
  headings: z.array(
    z.object({
      id: z.string().uuid(),
      display_order: z.number().int().min(0),
    })
  ).min(1),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "heading:manage");

    const body = await req.json();
    const { headings } = reorderSchema.parse(body);

    await prisma.$transaction(
      headings.map(({ id, display_order }) =>
        prisma.heading.update({
          where: { id },
          data: { display_order },
        })
      )
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
