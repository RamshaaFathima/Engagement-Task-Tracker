import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { hashPassword, verifyPassword } from "@/lib/password";
import { handleApiError, AppError } from "@/lib/errors";
import { z } from "zod";

const schema = z.object({
  new_password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirm_password: z.string(),
  current_password: z.string().optional(),
  is_first_time: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.user) throw new AppError("Unauthorized", 401);

    const body = await req.json();
    const data = schema.parse(body);

    if (data.new_password !== data.confirm_password) {
      throw new AppError("Passwords do not match", 422);
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: session.user.id },
    });

    // If not first-time, verify current password
    if (!data.is_first_time) {
      if (!data.current_password) {
        throw new AppError("Current password is required", 422);
      }
      const valid = await verifyPassword(data.current_password, user.password_hash);
      if (!valid) throw new AppError("Current password is incorrect", 401);
    }

    const newHash = await hashPassword(data.new_password);

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          password_hash: newHash,
          must_change_password: false,
          session_version: { increment: 1 },
        },
      });

      await tx.activityLog.create({
        data: {
          user_id: user.id,
          action_type: data.is_first_time ? "PASSWORD_SET" : "PASSWORD_CHANGED",
          entity_type: "USER",
          entity_id: user.id,
          description: data.is_first_time
            ? `${user.username} set their initial password`
            : `${user.username} changed their password`,
          ip_address:
            req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown",
        },
      });
    });

    // Update session
    const updatedUser = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
    });

    session.user = {
      ...session.user,
      must_change_password: false,
      session_version: updatedUser.session_version,
      phone_number: updatedUser.phone_number ?? null,
      phone_verified: updatedUser.phone_verified,
    };
    await session.save();

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
