"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { UserPlus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { UserTable } from "@/components/users/UserTable";
import { CreateUserDialog } from "@/components/users/CreateUserDialog";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: string;
  full_name: string;
  username: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
}

export default function UsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, meRes] = await Promise.all([
        fetch("/api/users"),
        fetch("/api/me"),
      ]);
      if (!usersRes.ok || !meRes.ok) {
        toast({ title: "Error", description: "Failed to load users", variant: "destructive" });
        return;
      }
      const [usersData, meData] = await Promise.all([usersRes.json(), meRes.json()]);
      setUsers(usersData.users ?? []);
      setCurrentUserId(meData.id ?? "");
    } catch {
      toast({ title: "Error", description: "Network error", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const allAdmins = users.filter((u) => u.role === "ADMIN");

  const filteredAdmins = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allAdmins.filter((u) => {
      const matchesSearch =
        !q ||
        u.full_name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && u.is_active) ||
        (statusFilter === "inactive" && !u.is_active);
      return matchesSearch && matchesStatus;
    });
  }, [allAdmins, search, statusFilter]);

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <PageHeader
        title="Admin Management"
        action={
          <Button
            onClick={() => setCreateOpen(true)}
            className="bg-rose-gold-primary hover:bg-rose-gold-deep text-white"
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Create Admin
          </Button>
        }
      />

      {!loading && allAdmins.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-grey pointer-events-none" />
            <Input
              placeholder="Search by name or username…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-1.5">
            {(["all", "active", "inactive"] as const).map((v) => (
              <Button
                key={v}
                size="sm"
                variant={statusFilter === v ? "default" : "outline"}
                onClick={() => setStatusFilter(v)}
                className={
                  statusFilter === v
                    ? "bg-rose-gold-primary hover:bg-rose-gold-deep text-white"
                    : ""
                }
              >
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </Button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <TableSkeleton />
      ) : allAdmins.length === 0 ? (
        <EmptyState
          title="No admins yet"
          description="Create the first admin account to get started."
          action={
            <Button
              onClick={() => setCreateOpen(true)}
              className="bg-rose-gold-primary hover:bg-rose-gold-deep text-white"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Create Admin
            </Button>
          }
        />
      ) : filteredAdmins.length === 0 ? (
        <EmptyState
          title="No results"
          description="No admins match your search. Try a different name or filter."
        />
      ) : (
        <UserTable
          users={filteredAdmins}
          currentUserId={currentUserId}
          onRefresh={fetchData}
        />
      )}

      <CreateUserDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={fetchData}
      />
    </div>
  );
}
