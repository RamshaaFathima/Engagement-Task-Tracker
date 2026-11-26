"use client";

import { useState } from "react";
import { MoreHorizontal, KeyRound, UserX, UserCheck, Pencil } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { UserStatusBadge } from "./UserStatusBadge";
import { EditUserDialog } from "./EditUserDialog";
import { CopyOnceCredentials } from "./CopyOnceCredentials";
import { useToast } from "@/hooks/use-toast";
import { getInitials } from "@/lib/utils";

interface User {
  id: string;
  full_name: string;
  username: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
}

interface UserTableProps {
  users: User[];
  currentUserId: string;
  onRefresh: () => void;
}

export function UserTable({ users, currentUserId, onRefresh }: UserTableProps) {
  const { toast } = useToast();
  const [editUser, setEditUser] = useState<User | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: "deactivate" | "activate" | "reset";
    user: User;
  } | null>(null);
  const [credentials, setCredentials] = useState<{ username: string; password: string } | null>(null);

  const handleAction = async () => {
    if (!confirmAction) return;
    let body: Record<string, unknown> = {};
    if (confirmAction.type === "deactivate") body = { is_active: false };
    else if (confirmAction.type === "activate") body = { is_active: true };
    else if (confirmAction.type === "reset") body = { action: "reset_password" };

    const res = await fetch(`/api/users/${confirmAction.user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Error", description: data.error || "Action failed", variant: "destructive" });
      throw new Error(data.error);
    }
    if (confirmAction.type === "reset" && data.new_password) {
      setCredentials({ username: confirmAction.user.username, password: data.new_password });
    } else {
      const msg = confirmAction.type === "deactivate" ? "User deactivated." : "User activated.";
      toast({ title: "Done", description: msg });
    }
    setConfirmAction(null);
    onRefresh();
  };

  const fmtDate = (d: string | null) =>
    d ? format(new Date(d), "MMM d, yyyy") : "Never";

  return (
    <>
      {/* Desktop table */}
      <div className="hidden lg:block overflow-hidden rounded-xl border border-rose-gold-border bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-rose-gold-border bg-rose-gold-blush/40">
              <th className="text-left px-4 py-3 font-medium text-muted-grey">Admin</th>
              <th className="text-left px-4 py-3 font-medium text-muted-grey">Role</th>
              <th className="text-left px-4 py-3 font-medium text-muted-grey">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted-grey">Last Login</th>
              <th className="text-left px-4 py-3 font-medium text-muted-grey">Created</th>
              <th className="w-10 px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-rose-gold-border">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-rose-gold-ivory/60 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8 bg-rose-gold-blush text-rose-gold-primary">
                      <AvatarFallback className="bg-rose-gold-blush text-rose-gold-primary text-xs font-medium">
                        {getInitials(user.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-charcoal">{user.full_name}</p>
                      <p className="text-xs text-muted-grey">@{user.username}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3"><RoleBadge role={user.role as "SUPERADMIN" | "ADMIN"} /></td>
                <td className="px-4 py-3"><UserStatusBadge is_active={user.is_active} /></td>
                <td className="px-4 py-3 text-muted-grey">{fmtDate(user.last_login_at)}</td>
                <td className="px-4 py-3 text-muted-grey">{fmtDate(user.created_at)}</td>
                <td className="px-4 py-3">
                  <UserActions
                    user={user}
                    isSelf={user.id === currentUserId}
                    onEdit={() => setEditUser(user)}
                    onReset={() => setConfirmAction({ type: "reset", user })}
                    onDeactivate={() => setConfirmAction({ type: "deactivate", user })}
                    onActivate={() => setConfirmAction({ type: "activate", user })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="lg:hidden space-y-3">
        {users.map((user) => (
          <Card key={user.id} className="p-4 border-rose-gold-border">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10 bg-rose-gold-blush">
                  <AvatarFallback className="bg-rose-gold-blush text-rose-gold-primary text-sm font-medium">
                    {getInitials(user.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-charcoal">{user.full_name}</p>
                  <p className="text-xs text-muted-grey">@{user.username}</p>
                </div>
              </div>
              <UserActions
                user={user}
                isSelf={user.id === currentUserId}
                onEdit={() => setEditUser(user)}
                onReset={() => setConfirmAction({ type: "reset", user })}
                onDeactivate={() => setConfirmAction({ type: "deactivate", user })}
                onActivate={() => setConfirmAction({ type: "activate", user })}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <RoleBadge role={user.role as "SUPERADMIN" | "ADMIN"} />
              <UserStatusBadge is_active={user.is_active} />
            </div>
            <div className="mt-2 text-xs text-muted-grey space-y-0.5">
              <p>Last login: {fmtDate(user.last_login_at)}</p>
              <p>Created: {fmtDate(user.created_at)}</p>
            </div>
          </Card>
        ))}
      </div>

      {editUser && (
        <EditUserDialog
          open={!!editUser}
          onClose={() => setEditUser(null)}
          onSaved={() => { setEditUser(null); onRefresh(); }}
          user={editUser}
        />
      )}

      <ConfirmDialog
        open={!!confirmAction}
        onOpenChange={(open) => { if (!open) setConfirmAction(null); }}
        onConfirm={handleAction}
        confirmLabel={
          confirmAction?.type === "deactivate" ? "Deactivate" :
          confirmAction?.type === "activate" ? "Activate" : "Reset"
        }
        variant={confirmAction?.type === "deactivate" ? "destructive" : "default"}
        title={
          confirmAction?.type === "deactivate"
            ? "Deactivate admin?"
            : confirmAction?.type === "activate"
            ? "Activate admin?"
            : "Reset password?"
        }
        description={
          confirmAction?.type === "deactivate"
            ? `${confirmAction.user.full_name}'s account will be disabled and their active session revoked.`
            : confirmAction?.type === "activate"
            ? `${confirmAction?.user.full_name}'s account will be re-enabled.`
            : `A new temporary password will be generated for ${confirmAction?.user.full_name}. Their current session will be revoked.`
        }
      />

      {credentials && (
        <CopyOnceCredentials
          open={!!credentials}
          onClose={() => setCredentials(null)}
          username={credentials.username}
          password={credentials.password}
          title="New Password Generated"
        />
      )}
    </>
  );
}

interface UserActionsProps {
  user: { id: string; is_active: boolean; full_name: string };
  isSelf: boolean;
  onEdit: () => void;
  onReset: () => void;
  onDeactivate: () => void;
  onActivate: () => void;
}

function UserActions({ user, isSelf, onEdit, onReset, onDeactivate, onActivate }: UserActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className="h-4 w-4 mr-2" /> Edit Name
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onReset}>
          <KeyRound className="h-4 w-4 mr-2" /> Reset Password
        </DropdownMenuItem>
        {!isSelf && (
          <>
            <DropdownMenuSeparator />
            {user.is_active ? (
              <DropdownMenuItem
                onClick={onDeactivate}
                className="text-destructive focus:text-destructive"
              >
                <UserX className="h-4 w-4 mr-2" /> Deactivate
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={onActivate} className="text-emerald-600 focus:text-emerald-600">
                <UserCheck className="h-4 w-4 mr-2" /> Activate
              </DropdownMenuItem>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
