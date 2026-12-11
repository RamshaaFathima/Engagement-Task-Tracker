import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { handleApiError } from "@/lib/errors";
import { z } from "zod";

const reorderSchema = z.object({
  tasks: z.array(
    z.object({
      id: z.string().uuid(),
      display_order: z.number().int().min(0),
    })
  ).min(1),
});

export async function POST(req: NextRequest) {
  try {
    await requireAuth();

    const body = await req.json();
    const { tasks } = reorderSchema.parse(body);

    // Batch update all display_order values in a transaction
    await prisma.$transaction(
      tasks.map(({ id, display_order }) =>
        prisma.task.update({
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
