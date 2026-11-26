"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface EditUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  user: { id: string; full_name: string; username: string };
}

export function EditUserDialog({ open, onClose, onSaved, user }: EditUserDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState(user.full_name);
  const [error, setError] = useState("");

  useEffect(() => {
    setFullName(user.full_name);
    setError("");
  }, [user.full_name, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) { setError("Full name is required"); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast({ title: "Error", description: data.error || "Failed to update user", variant: "destructive" });
        return;
      }
      toast({ title: "Saved", description: "Name updated successfully." });
      onSaved();
      onClose();
    } catch {
      toast({ title: "Error", description: "Network error. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={loading ? undefined : onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-charcoal">Edit Admin</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-charcoal">Username</Label>
            <Input value={user.username} disabled className="bg-muted" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit_full_name" className="text-charcoal">Full Name</Label>
            <Input
              id="edit_full_name"
              value={fullName}
              onChange={(e) => { setFullName(e.target.value); setError(""); }}
              className="border-rose-gold-border focus-visible:ring-rose-gold-primary"
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-rose-gold-primary hover:bg-rose-gold-deep text-white"
            >
              {loading ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
