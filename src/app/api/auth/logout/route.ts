import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const userId = session.user?.id;

    if (userId) {
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
      await prisma.activityLog.create({
        data: {
          user_id: userId,
          action_type: "LOGOUT",
          entity_type: "USER",
          entity_id: userId,
          description: `${session.user?.username} logged out`,
          ip_address: ip,
        },
      });
    }

    session.destroy();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
