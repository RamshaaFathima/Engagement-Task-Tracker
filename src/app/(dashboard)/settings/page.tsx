import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/session"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import {
  Info,
  Database,
  Clock,
  ShieldCheck,
  CheckCircle2,
  MessageSquare,
} from "lucide-react"
import { WahaCard } from "@/components/settings/WahaCard"

export default async function SettingsPage() {
  const user = await getCurrentUser()

  if (!user || user.role !== "SUPERADMIN") {
    redirect("/dashboard")
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold text-charcoal">Settings</h1>
        <p className="text-sm text-muted-grey mt-0.5">
          Application configuration and system information
        </p>
      </div>

      {/* WhatsApp (WAHA) */}
      <Card className="border-rose-gold-border bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center shrink-0">
              <MessageSquare className="h-4 w-4 text-rose-gold-primary" />
            </div>
            <div>
              <CardTitle className="text-base">WhatsApp (WAHA)</CardTitle>
              <CardDescription className="text-xs">Self-hosted WhatsApp API for reminders and OTP</CardDescription>
            </div>
          </div>
        </CardHeader>
        <Separator className="mb-4" />
        <CardContent>
          <WahaCard />
        </CardContent>
      </Card>

      {/* App Info */}
      <Card className="border-rose-gold-border bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center shrink-0">
              <Info className="h-4 w-4 text-rose-gold-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Application</CardTitle>
              <CardDescription className="text-xs">Build and version info</CardDescription>
            </div>
          </div>
        </CardHeader>
        <Separator className="mb-4" />
        <CardContent className="space-y-3">
          <InfoRow label="App name" value="Ramsha's Wedding Tracker" />
          <InfoRow
            label="Version"
            value={
              <Badge className="bg-rose-gold-blush text-rose-gold-deep border-rose-gold-border hover:bg-rose-gold-blush text-xs font-medium">
                v1.0.0
              </Badge>
            }
          />
          <InfoRow label="Framework" value="Next.js 14 (App Router)" />
          <InfoRow label="Deployment" value="Vercel" />
        </CardContent>
      </Card>

      {/* Database */}
      <Card className="border-rose-gold-border bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center shrink-0">
              <Database className="h-4 w-4 text-rose-gold-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Database</CardTitle>
              <CardDescription className="text-xs">Connection and storage</CardDescription>
            </div>
          </div>
        </CardHeader>
        <Separator className="mb-4" />
        <CardContent className="space-y-3">
          <InfoRow label="Provider" value="Vercel Postgres (Neon)" />
          <InfoRow label="ORM" value="Prisma" />
          <InfoRow
            label="Status"
            value={
              <span className="inline-flex items-center gap-1.5 text-sm text-green-700">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                Connected
              </span>
            }
          />
        </CardContent>
      </Card>

      {/* Sessions */}
      <Card className="border-rose-gold-border bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center shrink-0">
              <Clock className="h-4 w-4 text-rose-gold-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Sessions</CardTitle>
              <CardDescription className="text-xs">Session management behaviour</CardDescription>
            </div>
          </div>
        </CardHeader>
        <Separator className="mb-4" />
        <CardContent className="space-y-3">
          <InfoRow label="Session store" value="Iron Session (HTTP-only cookie)" />
          <InfoRow label="Inactivity timeout" value="8 hours" />
          <InfoRow label="Session invalidation" value="On password change or account deactivation" />
        </CardContent>
      </Card>

      {/* Security */}
      <Card className="border-rose-gold-border bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center shrink-0">
              <ShieldCheck className="h-4 w-4 text-rose-gold-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Security</CardTitle>
              <CardDescription className="text-xs">Active security measures</CardDescription>
            </div>
          </div>
        </CardHeader>
        <Separator className="mb-4" />
        <CardContent>
          <ul className="space-y-2.5">
            {[
              "bcrypt password hashing (cost factor 12)",
              "Login lockout after 5 consecutive failed attempts",
              "Session invalidated immediately on account deactivation",
              "HTTP-only, Secure, SameSite=Strict session cookie",
              "Role-based access control (SUPERADMIN / ADMIN)",
              "Must-change-password flag for provisioned accounts",
            ].map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm text-charcoal">
                <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Helper component ─────────────────────────────────────────────────────────

function InfoRow({
  label,
  value,
}: {
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-grey shrink-0">{label}</span>
      <span className="text-charcoal font-medium text-right">{value}</span>
    </div>
  )
}
