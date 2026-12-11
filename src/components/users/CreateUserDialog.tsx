"use client";

import { useState } from "react";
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
import { CopyOnceCredentials } from "./CopyOnceCredentials";

interface CreateUserDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateUserDialog({ open, onClose, onCreated }: CreateUserDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [errors, setErrors] = useState<{ full_name?: string; username?: string; phone_number?: string }>({});
  const [credentials, setCredentials] = useState<{ username: string; password: string } | null>(null);

  const validate = () => {
    const errs: typeof errors = {};
    if (!fullName.trim()) errs.full_name = "Full name is required";
    if (!username.trim()) errs.username = "Username is required";
    else if (!/^[a-zA-Z0-9_]{3,50}$/.test(username))
      errs.username = "3–50 characters, letters, numbers, and underscores only";
    if (!phoneNumber.trim()) errs.phone_number = "Phone number is required";
    else if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber.trim()))
      errs.phone_number = "Must be in E.164 format (e.g. +919876543210)";
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName.trim(), username: username.trim().toLowerCase(), phone_number: phoneNumber.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) {
          setErrors(data.errors);
        } else {
          toast({ title: "Error", description: data.error || "Failed to create user", variant: "destructive" });
        }
        return;
      }
      setCredentials({ username: data.data?.username ?? username.trim().toLowerCase(), password: data.temp_password });
      setFullName("");
      setUsername("");
      setPhoneNumber("");
      setErrors({});
      onClose();
      onCreated();
    } catch {
      toast({ title: "Error", description: "Network error. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDialogClose = () => {
    if (loading) return;
    setFullName("");
    setUsername("");
    setPhoneNumber("");
    setErrors({});
    onClose();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleDialogClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-charcoal">Create Admin Account</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="full_name" className="text-charcoal">Full Name</Label>
              <Input
                id="full_name"
                value={fullName}
                onChange={(e) => { setFullName(e.target.value); setErrors((p) => ({ ...p, full_name: undefined })); }}
                placeholder="e.g. Priya Sharma"
                className="border-rose-gold-border focus-visible:ring-rose-gold-primary"
              />
              {errors.full_name && <p className="text-xs text-destructive">{errors.full_name}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-charcoal">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setErrors((p) => ({ ...p, username: undefined })); }}
                placeholder="e.g. priya_sharma"
                className="border-rose-gold-border focus-visible:ring-rose-gold-primary"
              />
              {errors.username && <p className="text-xs text-destructive">{errors.username}</p>}
              <p className="text-xs text-muted-foreground">A temporary password will be generated automatically.</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone_number" className="text-charcoal">WhatsApp Number</Label>
              <Input
                id="phone_number"
                value={phoneNumber}
                onChange={(e) => { setPhoneNumber(e.target.value); setErrors((p) => ({ ...p, phone_number: undefined })); }}
                placeholder="+919876543210"
                className="border-rose-gold-border focus-visible:ring-rose-gold-primary"
              />
              {errors.phone_number && <p className="text-xs text-destructive">{errors.phone_number}</p>}
              <p className="text-xs text-muted-foreground">The admin will verify this number on first login.</p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleDialogClose} disabled={loading}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-rose-gold-primary hover:bg-rose-gold-deep text-white"
              >
                {loading ? "Creating…" : "Create Admin"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {credentials && (
        <CopyOnceCredentials
          open={!!credentials}
          onClose={() => setCredentials(null)}
          username={credentials.username}
          password={credentials.password}
          title="New Admin Credentials"
        />
      )}
    </>
  );
}
