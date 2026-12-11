import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError, AppError } from "@/lib/errors";
import { logActivity } from "@/lib/activity-logger";
import { hashPassword } from "@/lib/password";
import { createUserSchema } from "@/lib/validations/user";

function generateTempPassword(): string {
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const nums = "0123456789";
  const special = "!@#$%";
  const all = lower + upper + nums + special;
  // Guarantee at least one of each required character class
  const required = [
    upper[Math.floor(Math.random() * upper.length)],
    nums[Math.floor(Math.random() * nums.length)],
    special[Math.floor(Math.random() * special.length)],
  ];
  const rest = Array.from({ length: 9 }, () => all[Math.floor(Math.random() * all.length)]);
  return [...required, ...rest].sort(() => Math.random() - 0.5).join("");
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "user:manage");

    const users = await prisma.user.findMany({
      where: { role: "ADMIN" },
      select: {
        id: true,
        full_name: true,
        username: true,
        role: true,
        is_active: true,
        must_change_password: true,
        created_at: true,
        last_login_at: true,
        creator: { select: { full_name: true, username: true } },
      },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json({ data: users });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "user:manage");

    const body = await req.json();
    const data = createUserSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { username: data.username.toLowerCase() },
    });

    if (existing) {
      throw new AppError("Username already taken", 409);
    }

    const plainPassword = generateTempPassword();
    const hash = await hashPassword(plainPassword);

    const newUser = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const u = await tx.user.create({
        data: {
          full_name: data.full_name,
          username: data.username.toLowerCase(),
          password_hash: hash,
          role: "ADMIN",
          is_active: true,
          must_change_password: true,
          created_by: user.id,
          phone_number: data.phone_number,
          phone_verified: false,
        },
        select: {
          id: true,
          full_name: true,
          username: true,
          role: true,
          is_active: true,
          must_change_password: true,
          created_at: true,
        },
      });

      await logActivity({
        tx,
        userId: user.id,
        actionType: "ADMIN_CREATED",
        entityType: "USER",
        entityId: u.id,
        description: `Admin account created for ${u.full_name} (@${u.username})`,
        metadata: { created_username: u.username },
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown",
        userAgent: req.headers.get("user-agent") ?? "unknown",
      });

      return u;
    });

    // Return the plaintext password ONCE — it's not stored anywhere
    return NextResponse.json(
      { data: newUser, temp_password: plainPassword },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
