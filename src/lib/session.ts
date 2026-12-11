import { getIronSession, SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { AppError } from "./errors";

export interface SessionUser {
  id: string;
  username: string;
  full_name: string;
  role: "SUPERADMIN" | "ADMIN";
  must_change_password: boolean;
  session_version: number;
  phone_number: string | null;
  phone_verified: boolean;
}

export interface SessionData {
  user?: SessionUser;
}

export const SESSION_OPTIONS: SessionOptions = {
  cookieName: "wedding_tracker_session",
  password: process.env.SESSION_SECRET!,
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 28800, // 8 hours
  },
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), SESSION_OPTIONS);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await getSession();
  return session.user ?? null;
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AppError("Unauthorized", 401);
  return user;
}

export async function requireSuperAdmin(): Promise<SessionUser> {
  const user = await requireAuth();
  if (user.role !== "SUPERADMIN") throw new AppError("Forbidden", 403);
  return user;
}
