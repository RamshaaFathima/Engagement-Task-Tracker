"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

type Step = "idle" | "sent" | "verifying"

export default function VerifyPhonePage() {
  const router = useRouter()
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null)
  const [step, setStep] = useState<Step>("idle")
  const [code, setCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => setPhoneNumber(d.phone_number ?? null))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (countdown <= 0) return
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  async function sendOtp() {
    if (!phoneNumber) return
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/profile/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: phoneNumber }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to send code")
        return
      }
      setStep("sent")
      setCountdown(60)
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/profile/phone/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Invalid code")
        return
      }
      router.push("/dashboard")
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
            <Smartphone className="h-4 w-4 text-rose-gold-primary" />
          </div>
          <div>
            <CardTitle className="text-xl">Verify your phone</CardTitle>
            <CardDescription>
              We&apos;ll send a WhatsApp code to confirm your number
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-rose-gold-blush rounded-lg p-3">
          <p className="text-sm text-rose-gold-deep">
            Number: <span className="font-medium">{phoneNumber ?? "Loading…"}</span>
          </p>
        </div>

        {step === "idle" && (
          <Button
            className="w-full bg-rose-gold-primary hover:bg-rose-gold-deep text-white"
            onClick={sendOtp}
            disabled={loading || !phoneNumber}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Sending…
              </>
            ) : (
              "Send verification code"
            )}
          </Button>
        )}

        {step === "sent" && (
          <form onSubmit={verifyOtp} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code">Enter the 6-digit code sent to your WhatsApp</Label>
              <Input
                id="code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                maxLength={6}
                inputMode="numeric"
                disabled={loading}
                required
                className="tracking-widest text-center text-lg"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={loading || code.length !== 6}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Verifying…
                </>
              ) : (
                "Verify & continue"
              )}
            </Button>

            <button
              type="button"
              onClick={sendOtp}
              disabled={loading || countdown > 0}
              className="w-full text-sm text-muted-foreground hover:text-charcoal disabled:opacity-50"
            >
              {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
            </button>
          </form>
        )}

        {step === "idle" && error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
