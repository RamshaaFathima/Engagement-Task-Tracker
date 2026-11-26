"use client";

import { useState } from "react";
import { Copy, Check, AlertTriangle } from "lucide-react";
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

interface CopyOnceCredentialsProps {
  open: boolean;
  onClose: () => void;
  username: string;
  password: string;
  title?: string;
}

export function CopyOnceCredentials({
  open,
  onClose,
  username,
  password,
  title = "Admin Credentials",
}: CopyOnceCredentialsProps) {
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  const copy = async (text: string, type: "username" | "password") => {
    await navigator.clipboard.writeText(text);
    if (type === "username") {
      setCopiedUsername(true);
      setTimeout(() => setCopiedUsername(false), 2000);
    } else {
      setCopiedPassword(true);
      setTimeout(() => setCopiedPassword(false), 2000);
    }
  };

  const handleClose = () => {
    setCopiedUsername(false);
    setCopiedPassword(false);
    setAcknowledged(false);
    onClose();
  };

  const canClose = acknowledged || (copiedUsername && copiedPassword);

  return (
    <Dialog open={open} onOpenChange={canClose ? handleClose : undefined}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-charcoal">{title}</DialogTitle>
        </DialogHeader>

        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 flex gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-700">
            These credentials will <strong>not be shown again</strong>. Copy them before closing.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-charcoal">Username</Label>
            <div className="flex gap-2">
              <Input
                readOnly
                value={username}
                className="font-mono text-sm bg-rose-gold-blush border-rose-gold-border"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => copy(username, "username")}
                className="shrink-0 border-rose-gold-border"
              >
                {copiedUsername ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-charcoal">Temporary Password</Label>
            <div className="flex gap-2">
              <Input
                readOnly
                value={password}
                className="font-mono text-sm bg-rose-gold-blush border-rose-gold-border"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => copy(password, "password")}
                className="shrink-0 border-rose-gold-border"
              >
                {copiedPassword ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          {!canClose && (
            <Button
              variant="ghost"
              className="w-full text-muted-foreground text-sm"
              onClick={() => setAcknowledged(true)}
            >
              I&apos;ve saved these credentials
            </Button>
          )}
          <Button
            onClick={handleClose}
            disabled={!canClose}
            className="w-full bg-rose-gold-primary hover:bg-rose-gold-deep text-white"
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
