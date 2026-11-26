"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, UserX, UserCheck, Pencil } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { UserStatusBadge } from "@/components/users/UserStatusBadge";
import { EditUserDialog } from "@/components/users/EditUserDialog";
import { CopyOnceCredentials } from "@/components/users/CopyOnceCredentials";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { CardSkeleton } from "@/components/shared/LoadingSkeleton";
import { useToast } from "@/hooks/use-toast";
import { getInitials } from "@/lib/utils";

interface UserDetail {
  id: string;
  full_name: string;
  username: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
}

export default function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"deactivate" | "activate" | "reset" | null>(null);
  const [credentials, setCredentials] = useState<{ username: string; password: string } | null>(null);

  const fetchUser = async () => {
    setLoading(true);
    try {
      const [userRes, meRes] = await Promise.all([
        fetch(`/api/users/${userId}`),
        fetch("/api/me"),
      ]);
      if (!userRes.ok) { toast({ title: "Error", description: "User not found", variant: "destructive" }); return; }
      const [userData, meData] = await Promise.all([userRes.json(), meRes.json()]);
      setUser(userData.data ?? userData);
      setCurrentUserId(meData.id ?? "");
    } catch {
      toast({ title: "Error", description: "Network error", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUser(); }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAction = async () => {
    if (!confirmAction || !user) return;
    let body: Record<string, unknown> = {};
    if (confirmAction === "deactivate") body = { is_active: false };
    else if (confirmAction === "activate") body = { is_active: true };
    else body = { action: "reset_password" };

    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Error", description: data.error || "Action failed", variant: "destructive" });
      throw new Error(data.error);
    }
    if (confirmAction === "reset" && data.temp_password) {
      setCredentials({ username: user.username, password: data.temp_password });
    } else {
      toast({ title: "Done", description: confirmAction === "deactivate" ? "User deactivated." : "User activated." });
      fetchUser();
    }
    setConfirmAction(null);
  };

  if (loading) return <div className="p-4 lg:p-6"><CardSkeleton /></div>;
  if (!user) return null;

  const isSelf = user.id === currentUserId;
  const fmtDate = (d: string | null) => d ? format(new Date(d), "MMM d, yyyy 'at' h:mm a") : "Never";

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push("/users")} className="text-muted-grey">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-semibold text-charcoal">Admin Details</h1>
      </div>

      <Card className="p-6 border-rose-gold-border">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14 bg-rose-gold-blush">
              <AvatarFallback className="bg-rose-gold-blush text-rose-gold-primary text-lg font-semibold">
                {getInitials(user.full_name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-lg font-semibold text-charcoal">{user.full_name}</h2>
              <p className="text-muted-grey">@{user.username}</p>
              <div className="flex gap-2 mt-1.5">
                <RoleBadge role={user.role as "SUPERADMIN" | "ADMIN"} />
                <UserStatusBadge is_active={user.is_active} />
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-5 bg-rose-gold-border" />

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-muted-grey font-medium">Last Login</dt>
            <dd className="text-charcoal mt-0.5">{fmtDate(user.last_login_at)}</dd>
          </div>
          <div>
            <dt className="text-muted-grey font-medium">Account Created</dt>
            <dd className="text-charcoal mt-0.5">{fmtDate(user.created_at)}</dd>
          </div>
        </dl>

        <Separator className="my-5 bg-rose-gold-border" />

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} className="border-rose-gold-border">
            <Pencil className="h-4 w-4 mr-1.5" /> Edit Name
          </Button>
          <Button variant="outline" size="sm" onClick={() => setConfirmAction("reset")} className="border-rose-gold-border">
            <KeyRound className="h-4 w-4 mr-1.5" /> Reset Password
          </Button>
          {!isSelf && (
            user.is_active ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction("deactivate")}
                className="border-destructive/30 text-destructive hover:bg-destructive/5"
              >
                <UserX className="h-4 w-4 mr-1.5" /> Deactivate
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction("activate")}
                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              >
                <UserCheck className="h-4 w-4 mr-1.5" /> Activate
              </Button>
            )
          )}
        </div>
      </Card>

      {editOpen && (
        <EditUserDialog
          open={editOpen}
          onClose={() => setEditOpen(false)}
          onSaved={() => { setEditOpen(false); fetchUser(); }}
          user={user}
        />
      )}

      <ConfirmDialog
        open={!!confirmAction}
        onOpenChange={(open) => { if (!open) setConfirmAction(null); }}
        onConfirm={handleAction}
        confirmLabel={
          confirmAction === "deactivate" ? "Deactivate" :
          confirmAction === "activate" ? "Activate" : "Reset"
        }
        variant={confirmAction === "deactivate" ? "destructive" : "default"}
        title={
          confirmAction === "deactivate" ? "Deactivate admin?" :
          confirmAction === "activate" ? "Activate admin?" : "Reset password?"
        }
        description={
          confirmAction === "deactivate"
            ? `${user.full_name}'s account will be disabled and their active session revoked.`
            : confirmAction === "activate"
            ? `${user.full_name}'s account will be re-enabled.`
            : `A new temporary password will be generated for ${user.full_name}.`
        }
      />

      {credentials && (
        <CopyOnceCredentials
          open={!!credentials}
          onClose={() => { setCredentials(null); fetchUser(); }}
          username={credentials.username}
          password={credentials.password}
          title="New Password Generated"
        />
      )}
    </div>
  );
}
