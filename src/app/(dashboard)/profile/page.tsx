"use client"

import { useState, useEffect } from "react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { RoleBadge } from "@/components/shared/RoleBadge"
import { CardSkeleton } from "@/components/shared/LoadingSkeleton"
import { toast } from "@/hooks/use-toast"
import {
  User,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  XCircle,
  Smartphone,
  Phone,
} from "lucide-react"

interface Me {
  id: string
  username: string
  full_name: string
  role: "SUPERADMIN" | "ADMIN"
  phone_number?: string | null
  phone_verified?: boolean
  notifications_enabled?: boolean
}

interface PasswordForm {
  current_password: string
  new_password: string
  confirm_password: string
}

interface PasswordStrength {
  minLength: boolean
  uppercase: boolean
  lowercase: boolean
  digit: boolean
  special: boolean
}

function checkStrength(password: string): PasswordStrength {
  return {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    digit: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  }
}

function allMet(strength: PasswordStrength): boolean {
  return Object.values(strength).every(Boolean)
}

export default function ProfilePage() {
  const [user, setUser] = useState<Me | null>(null)
  const [loadingUser, setLoadingUser] = useState(true)

  const [form, setForm] = useState<PasswordForm>({
    current_password: "",
    new_password: "",
    confirm_password: "",
  })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState("")
  const [changeSuccess, setChangeSuccess] = useState(false)

  // Phone verification state
  const [phoneStep, setPhoneStep] = useState<"idle" | "sent" | "verified">("idle")
  const [phoneInput, setPhoneInput] = useState("")
  const [codeInput, setCodeInput] = useState("")
  const [phoneError, setPhoneError] = useState("")
  const [phoneSending, setPhoneSending] = useState(false)

  const strength = checkStrength(form.new_password)

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.id) {
          setUser(d)
          if (d.phone_verified) {
            setPhoneStep("verified")
            setPhoneInput(d.phone_number ?? "")
          } else if (d.phone_number) {
            setPhoneStep("sent")
            setPhoneInput(d.phone_number)
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingUser(false))
  }, [])

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError("")
    setChangeSuccess(false)

    if (!form.current_password) {
      setFormError("Current password is required")
      return
    }
    if (!allMet(strength)) {
      setFormError("New password does not meet all requirements")
      return
    }
    if (form.new_password !== form.confirm_password) {
      setFormError("New passwords do not match")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: form.current_password,
          new_password: form.new_password,
          confirm_password: form.confirm_password,
          is_first_time: false,
        }),
      })
      const data = await res.json()

      if (!res.ok) {
        setFormError(data.error || "Failed to change password")
        return
      }

      setChangeSuccess(true)
      setForm({ current_password: "", new_password: "", confirm_password: "" })
      toast({ title: "Password changed", description: "Your password has been updated successfully." })
    } catch {
      setFormError("Network error. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault()
    setPhoneError("")
    setPhoneSending(true)
    try {
      const res = await fetch("/api/profile/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: phoneInput }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPhoneError(data.error ?? "Failed to send code")
        return
      }
      setPhoneStep("sent")
      toast({ title: "Verification code sent", description: "Check your WhatsApp for the 6-digit code." })
    } catch {
      setPhoneError("Network error. Please try again.")
    } finally {
      setPhoneSending(false)
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    setPhoneError("")
    setPhoneSending(true)
    try {
      const res = await fetch("/api/profile/phone/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeInput }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPhoneError(data.error ?? "Invalid code")
        return
      }
      setPhoneStep("verified")
      setUser((u) => u ? { ...u, phone_number: phoneInput, phone_verified: true, notifications_enabled: true } : u)
      toast({ title: "WhatsApp verified!", description: "WhatsApp notifications are now enabled." })
    } catch {
      setPhoneError("Network error. Please try again.")
    } finally {
      setPhoneSending(false)
    }
  }

  if (loadingUser) {
    return (
      <div className="space-y-4 max-w-lg">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="text-xl font-semibold text-charcoal">Profile</h1>
        <p className="text-sm text-muted-grey mt-0.5">Your account information</p>
      </div>

      {/* User Info Card */}
      <Card className="border-rose-gold-border bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center shrink-0">
              <User className="h-4 w-4 text-rose-gold-primary" />
            </div>
            <CardTitle className="text-base">Account details</CardTitle>
          </div>
        </CardHeader>
        <Separator className="mb-4" />
        <CardContent className="space-y-4">
          {user ? (
            <>
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-muted-grey">Full name</span>
                <span className="font-medium text-charcoal">{user.full_name}</span>
              </div>
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-muted-grey">Username</span>
                <span className="font-medium text-charcoal">@{user.username}</span>
              </div>
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-muted-grey">Role</span>
                <RoleBadge role={user.role} />
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-grey">Could not load user info.</p>
          )}
        </CardContent>
      </Card>

      {/* Phone Number Card */}
      <Card className="border-rose-gold-border bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center shrink-0">
              <Smartphone className="h-4 w-4 text-rose-gold-primary" />
            </div>
            <div>
              <CardTitle className="text-base">WhatsApp number</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Verify your number to receive WhatsApp task reminders
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <Separator className="mb-4" />
        <CardContent>
          {phoneStep === "verified" ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  <span className="font-medium">{phoneInput}</span> — verified, WhatsApp notifications enabled
                </span>
              </div>
              <button
                onClick={() => { setPhoneStep("idle"); setPhoneInput(""); setCodeInput(""); setPhoneError("") }}
                className="text-xs text-rose-gold-primary hover:underline"
              >
                Change number
              </button>
            </div>
          ) : phoneStep === "sent" ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-grey">
                Code sent to <span className="font-medium text-charcoal">{phoneInput}</span>. Enter the 6-digit code below.
              </p>
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <Input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="text-center text-lg tracking-widest"
                  disabled={phoneSending}
                />
                {phoneError && (
                  <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{phoneError}</p>
                )}
                <div className="flex gap-2">
                  <Button type="submit" disabled={phoneSending || codeInput.length !== 6} className="flex-1">
                    {phoneSending ? <><Loader2 className="h-4 w-4 animate-spin mr-1" /> Verifying…</> : "Verify"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={phoneSending}
                    onClick={() => { setPhoneStep("idle"); setCodeInput(""); setPhoneError("") }}
                  >
                    Change number
                  </Button>
                </div>
                <button
                  type="button"
                  onClick={handleSendOtp as any}
                  disabled={phoneSending}
                  className="text-xs text-rose-gold-primary hover:underline disabled:opacity-50"
                >
                  Resend code
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="phone-input" className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  WhatsApp number (E.164 format)
                </Label>
                <Input
                  id="phone-input"
                  type="tel"
                  placeholder="+919876543210"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  disabled={phoneSending}
                />
                <p className="text-xs text-muted-grey">Include country code, e.g. +91 for India</p>
              </div>
              {phoneError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{phoneError}</p>
              )}
              <Button type="submit" disabled={phoneSending || !phoneInput} className="w-full">
                {phoneSending ? <><Loader2 className="h-4 w-4 animate-spin mr-1" /> Sending…</> : "Send verification code"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Change Password Card */}
      <Card className="border-rose-gold-border bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center shrink-0">
              <Lock className="h-4 w-4 text-rose-gold-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Change password</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Choose a strong password to keep your account secure
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <Separator className="mb-4" />
        <CardContent>
          {changeSuccess && (
            <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2 mb-4">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Password changed successfully.
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {/* Current password */}
            <div className="space-y-2">
              <Label htmlFor="current_password">Current password</Label>
              <div className="relative">
                <Input
                  id="current_password"
                  type={showCurrent ? "text" : "password"}
                  placeholder="Enter your current password"
                  value={form.current_password}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, current_password: e.target.value }))
                  }
                  disabled={submitting}
                  required
                  className="pr-10"
                />
                <ToggleVisibility
                  show={showCurrent}
                  onToggle={() => setShowCurrent((v) => !v)}
                />
              </div>
            </div>

            {/* New password */}
            <div className="space-y-2">
              <Label htmlFor="new_password">New password</Label>
              <div className="relative">
                <Input
                  id="new_password"
                  type={showNew ? "text" : "password"}
                  placeholder="Choose a new password"
                  value={form.new_password}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, new_password: e.target.value }))
                  }
                  disabled={submitting}
                  required
                  className="pr-10"
                />
                <ToggleVisibility
                  show={showNew}
                  onToggle={() => setShowNew((v) => !v)}
                />
              </div>

              {/* Strength requirements — always visible once user starts typing */}
              {form.new_password.length > 0 && (
                <div className="rounded-lg border border-rose-gold-border bg-rose-gold-ivory p-3 space-y-1.5 text-xs">
                  <p className="font-medium text-charcoal mb-2">Password requirements</p>
                  <StrengthItem met={strength.minLength} label="At least 8 characters" />
                  <StrengthItem met={strength.uppercase} label="At least one uppercase letter (A–Z)" />
                  <StrengthItem met={strength.lowercase} label="At least one lowercase letter (a–z)" />
                  <StrengthItem met={strength.digit} label="At least one digit (0–9)" />
                  <StrengthItem met={strength.special} label="At least one special character (!@#$…)" />
                </div>
              )}
            </div>

            {/* Confirm password */}
            <div className="space-y-2">
              <Label htmlFor="confirm_password">Confirm new password</Label>
              <div className="relative">
                <Input
                  id="confirm_password"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Repeat your new password"
                  value={form.confirm_password}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, confirm_password: e.target.value }))
                  }
                  disabled={submitting}
                  required
                  className="pr-10"
                />
                <ToggleVisibility
                  show={showConfirm}
                  onToggle={() => setShowConfirm((v) => !v)}
                />
              </div>
              {form.confirm_password.length > 0 &&
                form.new_password !== form.confirm_password && (
                  <p className="text-xs text-red-600">Passwords do not match</p>
                )}
            </div>

            {formError && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  Updating…
                </>
              ) : (
                "Change password"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Small helpers ────────────────────────────────────────────────────────────

function ToggleVisibility({
  show,
  onToggle,
}: {
  show: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-grey hover:text-charcoal"
      onClick={onToggle}
    >
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  )
}

function StrengthItem({ met, label }: { met: boolean; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      {met ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
      ) : (
        <XCircle className="h-3.5 w-3.5 text-muted-grey shrink-0" />
      )}
      <span className={met ? "text-green-700" : "text-muted-grey"}>{label}</span>
    </div>
  )
}
