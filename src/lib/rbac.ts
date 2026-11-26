import { AppError } from "./errors";

type Role = "SUPERADMIN" | "ADMIN";

type Action =
  | "task:create"
  | "task:edit"
  | "task:delete"
  | "task:view"
  | "task:history:view"
  | "task:history:restore"
  | "heading:manage"
  | "user:manage"
  | "activity:view:all"
  | "activity:view:own"
  | "settings:manage";

const PERMISSIONS: Record<Role, Action[]> = {
  SUPERADMIN: [
    "task:create",
    "task:edit",
    "task:delete",
    "task:view",
    "task:history:view",
    "task:history:restore",
    "heading:manage",
    "user:manage",
    "activity:view:all",
    "activity:view:own",
    "settings:manage",
  ],
  ADMIN: [
    "task:create",
    "task:edit",
    "task:delete",
    "task:view",
    "task:history:view",
    "activity:view:own",
  ],
};

export function can(role: Role, action: Action): boolean {
  return PERMISSIONS[role]?.includes(action) ?? false;
}

export function assertCan(role: Role, action: Action): void {
  if (!can(role, action)) {
    throw new AppError("Forbidden: insufficient permissions", 403);
  }
}
