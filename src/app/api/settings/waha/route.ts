import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { assertCan } from "@/lib/rbac";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "heading:manage");

    const url = process.env.WAHA_API_URL ?? ""
    const session = process.env.WAHA_SESSION ?? "default"
    const hasApiKey = !!process.env.WAHA_API_KEY

    return NextResponse.json({ url, session, hasApiKey });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    assertCan(user.role as "SUPERADMIN" | "ADMIN", "heading:manage");

    const { action } = await req.json();

    if (action !== "test") {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    const baseUrl = process.env.WAHA_API_URL
    const session = process.env.WAHA_SESSION ?? "default"
    const apiKey = process.env.WAHA_API_KEY

    if (!baseUrl) {
      return NextResponse.json({ connected: false, detail: "WAHA_API_URL is not set" });
    }

    try {
      const res = await fetch(`${baseUrl}/api/sessions/${session}`, {
        headers: apiKey ? { "X-Api-Key": apiKey } : {},
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        const data = await res.json();
        const status = data?.status ?? "unknown";
        return NextResponse.json({ connected: status === "WORKING", status, detail: null });
      } else {
        const text = await res.text();
        return NextResponse.json({ connected: false, status: null, detail: `${res.status}: ${text}` });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ connected: false, status: null, detail: msg });
    }
  } catch (err) {
    return handleApiError(err);
  }
}
