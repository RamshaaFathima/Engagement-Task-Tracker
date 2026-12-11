import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { verifyPassword } from "@/lib/password";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { loginSchema } from "@/lib/validations/auth";

const MAX_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = loginSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const ua = req.headers.get("user-agent") ?? "unknown";

    const user = await prisma.user.findUnique({
      where: { username: username.toLowerCase() },
    });

    if (!user || !user.is_active) {
      // Log failed attempt without revealing reason
      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            failed_login_attempts: { increment: 1 },
          },
        });
        await prisma.activityLog.create({
          data: {
            user_id: user.id,
            action_type: "LOGIN_FAILED",
            entity_type: "USER",
            entity_id: user.id,
            description: `Failed login attempt for ${user.username}`,
            ip_address: ip,
            user_agent: ua,
          },
        });
      }
      throw new AppError("Invalid username or password", 401);
    }

    // Check lockout
    if (user.locked_until && user.locked_until > new Date()) {
      const secondsLeft = Math.ceil(
        (user.locked_until.getTime() - Date.now()) / 1000
      );
      return NextResponse.json(
        {
          error: `Account locked. Try again in ${Math.ceil(secondsLeft / 60)} minutes.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(secondsLeft) },
        }
      );
    }

    const valid = await verifyPassword(password, user.password_hash);

    if (!valid) {
      const newAttempts = user.failed_login_attempts + 1;
      const shouldLock = newAttempts >= MAX_ATTEMPTS;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failed_login_attempts: newAttempts,
          locked_until: shouldLock
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
            : null,
        },
      });

      await prisma.activityLog.create({
        data: {
          user_id: user.id,
          action_type: "LOGIN_FAILED",
          entity_type: "USER",
          entity_id: user.id,
          description: shouldLock
            ? `Account locked after ${MAX_ATTEMPTS} failed attempts`
            : `Failed login attempt (${newAttempts}/${MAX_ATTEMPTS})`,
          ip_address: ip,
          user_agent: ua,
        },
      });

      if (shouldLock) {
        throw new AppError(
          `Account locked after ${MAX_ATTEMPTS} failed attempts. Try again in ${LOCKOUT_MINUTES} minutes.`,
          429
        );
      }

      throw new AppError("Invalid username or password", 401);
    }

    // Success
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: new Date(),
      },
    });

    await prisma.activityLog.create({
      data: {
        user_id: user.id,
        action_type: "LOGIN_SUCCESS",
        entity_type: "USER",
        entity_id: user.id,
        description: `${user.username} logged in`,
        ip_address: ip,
        user_agent: ua,
      },
    });

    const session = await getSession();
    session.user = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role as "SUPERADMIN" | "ADMIN",
      must_change_password: user.must_change_password,
      session_version: user.session_version,
      phone_number: user.phone_number ?? null,
      phone_verified: user.phone_verified,
    };
    await session.save();

    return NextResponse.json({
      success: true,
      must_change_password: user.must_change_password,
      role: user.role,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
