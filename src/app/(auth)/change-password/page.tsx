"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Loader2, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export default function ChangePasswordPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    new_password: "",
    confirm_password: "",
  })
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")

    if (form.new_password !== form.confirm_password) {
      setError("Passwords do not match")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          new_password: form.new_password,
          confirm_password: form.confirm_password,
          is_first_time: true,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Failed to change password")
        return
      }

      router.push("/verify-phone")
      router.refresh()
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="shadow-lg border-rose-gold-border">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center">
            <Lock className="h-4 w-4 text-rose-gold-primary" />
          </div>
          <div>
            <CardTitle className="text-xl">Set your password</CardTitle>
            <CardDescription>
              Please choose a secure password before continuing
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="bg-rose-gold-blush rounded-lg p-3 mb-4">
          <p className="text-sm text-rose-gold-deep">
            Password must be at least 8 characters with one uppercase letter and one number.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new_password">New password</Label>
            <div className="relative">
              <Input
                id="new_password"
                type={showNew ? "text" : "password"}
                placeholder="Choose a strong password"
                value={form.new_password}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, new_password: e.target.value }))
                }
                disabled={loading}
                required
                className="pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-grey hover:text-charcoal"
                onClick={() => setShowNew((v) => !v)}
                tabIndex={-1}
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm_password">Confirm password</Label>
            <div className="relative">
              <Input
                id="confirm_password"
                type={showConfirm ? "text" : "password"}
                placeholder="Repeat your password"
                value={form.confirm_password}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    confirm_password: e.target.value,
                  }))
                }
                disabled={loading}
                required
                className="pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-grey hover:text-charcoal"
                onClick={() => setShowConfirm((v) => !v)}
                tabIndex={-1}
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating password...
              </>
            ) : (
              "Set password & continue"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
