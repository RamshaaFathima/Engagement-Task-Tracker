import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { hashPassword } from "@/lib/password";
import { updateUserSchema } from "@/lib/validations/user";
import { z } from "zod";

const resetPasswordSchema = z.object({
  action: z.literal("reset_password"),
  new_password: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[0-9]/),
});

export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "user:manage");

    const target = await prisma.user.findUnique({
      where: { id: params.userId },
      select: {
        id: true,
        full_name: true,
        username: true,
        role: true,
        is_active: true,
        must_change_password: true,
        created_at: true,
        updated_at: true,
        last_login_at: true,
        creator: { select: { full_name: true, username: true } },
      },
    });

    if (!target) throw new AppError("User not found", 404);

    return NextResponse.json({ data: target });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "user:manage");

    const body = await req.json();
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";

    // Handle password reset separately
    const resetParsed = resetPasswordSchema.safeParse(body);
    if (resetParsed.success) {
      const hash = await hashPassword(resetParsed.data.new_password);
      const tempPwd = resetParsed.data.new_password;

      await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        const target = await tx.user.findUnique({ where: { id: params.userId } });
        if (!target) throw new AppError("User not found", 404);

        await tx.user.update({
          where: { id: params.userId },
          data: {
            password_hash: hash,
            must_change_password: true,
            session_version: { increment: 1 },
          },
        });

        await logActivity({
          tx,
          userId: user.id,
          actionType: "ADMIN_PASSWORD_RESET",
          entityType: "USER",
          entityId: params.userId,
          description: `Password reset for ${target.username} by ${user.username}`,
          ipAddress: ip,
        });
      });

      return NextResponse.json({ success: true, temp_password: tempPwd });
    }

    const data = updateUserSchema.parse(body);

    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const target = await tx.user.findUnique({ where: { id: params.userId } });
      if (!target) throw new AppError("User not found", 404);

      const updateData: Record<string, unknown> = {};
      if (data.full_name !== undefined) updateData.full_name = data.full_name;
      if (data.is_active !== undefined) {
        updateData.is_active = data.is_active;
        if (!data.is_active) {
          // Invalidate session
          updateData.session_version = target.session_version + 1;
        }
      }

      const u = await tx.user.update({
        where: { id: params.userId },
        data: updateData,
        select: {
          id: true,
          full_name: true,
          username: true,
          role: true,
          is_active: true,
          last_login_at: true,
          created_at: true,
        },
      });

      let actionType = "ADMIN_UPDATED";
      if (data.is_active === true) actionType = "ADMIN_ACTIVATED";
      else if (data.is_active === false) actionType = "ADMIN_DEACTIVATED";

      await logActivity({
        tx,
        userId: user.id,
        actionType,
        entityType: "USER",
        entityId: params.userId,
        description: `Admin ${target.username} ${actionType === "ADMIN_ACTIVATED" ? "activated" : actionType === "ADMIN_DEACTIVATED" ? "deactivated" : "updated"}`,
        metadata: data,
        ipAddress: ip,
      });

      return u;
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
