import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, getSession } from "@/lib/session";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { verifyPhoneSchema } from "@/lib/validations/phone";

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await requireAuth();

    const body = await req.json();
    const { code } = verifyPhoneSchema.parse(body);

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: sessionUser.id },
      select: {
        phone_number: true,
        phone_verification_code: true,
        phone_verification_expires_at: true,
      },
    });

    if (!user.phone_verification_code || !user.phone_verification_expires_at) {
      throw new AppError("No pending verification. Please request a new code.", 400);
    }

    if (new Date() > user.phone_verification_expires_at) {
      throw new AppError("Verification code has expired. Please request a new one.", 400);
    }

    if (user.phone_verification_code !== code) {
      throw new AppError("Invalid verification code.", 400);
    }

    await prisma.user.update({
      where: { id: sessionUser.id },
      data: {
        phone_verified: true,
        notifications_enabled: true,
        phone_verification_code: null,
        phone_verification_expires_at: null,
        phone_verification_attempts: 0,
        phone_verification_window: null,
      },
    });

    await logActivity({
      userId: sessionUser.id,
      actionType: "PHONE_VERIFIED",
      entityType: "USER",
      entityId: sessionUser.id,
      description: `Phone number ${user.phone_number} verified`,
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown",
      userAgent: req.headers.get("user-agent") ?? "unknown",
    });

    const session = await getSession();
    if (session.user) {
      session.user.phone_verified = true;
      await session.save();
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
