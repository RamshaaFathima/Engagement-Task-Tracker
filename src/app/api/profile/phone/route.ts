import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { savePhoneSchema } from "@/lib/validations/phone";
import { generateOtp } from "@/lib/sms";
import { sendWhatsApp } from "@/lib/whatsapp";

const OTP_EXPIRY_MINUTES = 10;
const MAX_ATTEMPTS_PER_WINDOW = 3;
const WINDOW_DURATION_MINUTES = 60;

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await requireAuth();

    const body = await req.json();
    const { phone_number } = savePhoneSchema.parse(body);

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: sessionUser.id },
      select: {
        phone_verification_attempts: true,
        phone_verification_window: true,
      },
    });

    // Rate limit: max 3 OTPs per hour
    const now = new Date();
    const windowExpiry = user.phone_verification_window
      ? new Date(user.phone_verification_window.getTime() + WINDOW_DURATION_MINUTES * 60 * 1000)
      : null;

    if (
      windowExpiry &&
      windowExpiry > now &&
      user.phone_verification_attempts >= MAX_ATTEMPTS_PER_WINDOW
    ) {
      const minutesLeft = Math.ceil((windowExpiry.getTime() - now.getTime()) / 60000);
      throw new AppError(
        `Too many attempts. Please try again in ${minutesLeft} minute(s).`,
        429
      );
    }

    const otp = generateOtp();
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);

    const isNewWindow = !windowExpiry || windowExpiry <= now;

    await prisma.user.update({
      where: { id: sessionUser.id },
      data: {
        phone_number,
        phone_verified: false,
        notifications_enabled: false,
        phone_verification_code: otp,
        phone_verification_expires_at: expiresAt,
        phone_verification_attempts: isNewWindow ? 1 : { increment: 1 },
        phone_verification_window: isNewWindow ? now : undefined,
      },
    });

    await sendWhatsApp(phone_number, `Your Engagement Tracker verification code is: ${otp}. Expires in ${OTP_EXPIRY_MINUTES} minutes.`);

    await logActivity({
      userId: sessionUser.id,
      actionType: "PHONE_OTP_SENT",
      entityType: "USER",
      entityId: sessionUser.id,
      description: `Phone verification OTP sent to ${phone_number}`,
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown",
      userAgent: req.headers.get("user-agent") ?? "unknown",
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
