"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

type Step = "enter-phone" | "enter-code"

export default function VerifyPhonePage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>("enter-phone")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [code, setCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [countdown, setCountdown] = useState(0)

  function startCountdown() {
    setCountdown(60)
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { clearInterval(interval); return 0 }
        return c - 1
      })
    }, 1000)
  }

  async function sendOtp() {
    setError("")
    if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber.trim())) {
      setError("Enter a valid number in E.164 format, e.g. +919876543210")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/profile/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: phoneNumber.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to send code")
        return
      }
      setStep("enter-code")
      startCountdown()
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
            <CardTitle className="text-xl">Verify your WhatsApp</CardTitle>
            <CardDescription>
              {step === "enter-phone"
                ? "Enter your WhatsApp number to receive a verification code"
                : `Code sent to ${phoneNumber}`}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {step === "enter-phone" && (
          <>
            <div className="space-y-2">
              <Label htmlFor="phone">WhatsApp number</Label>
              <Input
                id="phone"
                value={phoneNumber}
                onChange={(e) => { setPhoneNumber(e.target.value); setError("") }}
                placeholder="+919876543210"
                inputMode="tel"
                disabled={loading}
              />
              <p className="text-xs text-muted-foreground">Include country code, e.g. +91 for India</p>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">{error}</p>
            )}

            <Button
              className="w-full bg-rose-gold-primary hover:bg-rose-gold-deep text-white"
              onClick={sendOtp}
              disabled={loading || !phoneNumber.trim()}
            >
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Sending…</> : "Send code"}
            </Button>
          </>
        )}

        {step === "enter-code" && (
          <form onSubmit={verifyOtp} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code">6-digit verification code</Label>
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
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">{error}</p>
            )}

            <Button
              type="submit"
              className="w-full bg-rose-gold-primary hover:bg-rose-gold-deep text-white"
              disabled={loading || code.length !== 6}
            >
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Verifying…</> : "Verify & continue"}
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
      </CardContent>
    </Card>
  )
}
