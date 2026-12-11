"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Loader2, CheckCircle2, XCircle, AlertCircle, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"

interface WahaStatus {
  connected: boolean
  status: string | null
  detail: string | null
}

export function WahaCard() {
  const [config, setConfig] = useState<{ url: string; session: string; hasApiKey: boolean } | null>(null)
  const [wahaStatus, setWahaStatus] = useState<WahaStatus | null>(null)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    fetch("/api/settings/waha")
      .then((r) => r.json())
      .then((d) => setConfig(d))
      .catch(() => {})
  }, [])

  async function handleTest() {
    setTesting(true)
    setWahaStatus(null)
    try {
      const res = await fetch("/api/settings/waha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test" }),
      })
      const data = await res.json()
      setWahaStatus(data)
    } catch {
      setWahaStatus({ connected: false, status: null, detail: "Network error" })
    } finally {
      setTesting(false)
    }
  }

  const notConfigured = !config?.url

  return (
    <div className="space-y-4">
      {/* Config summary */}
      <div className="space-y-2.5 text-sm">
        <ConfigRow
          label="Base URL"
          value={config?.url || <span className="text-muted-grey italic">Not set</span>}
        />
        <ConfigRow
          label="Session"
          value={config?.session || <span className="text-muted-grey italic">default</span>}
        />
        <ConfigRow
          label="API key"
          value={
            config?.hasApiKey
              ? <span className="text-green-700 font-medium">Configured</span>
              : <span className="text-muted-grey italic">None</span>
          }
        />
      </div>

      {notConfigured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            Set <code className="font-mono text-xs bg-amber-100 px-1 rounded">WAHA_API_URL</code> in your environment variables to enable WhatsApp messaging.
          </span>
        </div>
      )}

      {/* Connection status */}
      {wahaStatus && (
        <div className={cn(
          "flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm",
          wahaStatus.connected
            ? "border-green-200 bg-green-50 text-green-800"
            : "border-red-200 bg-red-50 text-red-800"
        )}>
          {wahaStatus.connected
            ? <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
            : <XCircle className="h-4 w-4 mt-0.5 shrink-0" />
          }
          <div className="space-y-0.5">
            <p className="font-medium">
              {wahaStatus.connected ? "Connected" : "Not connected"}
              {wahaStatus.status ? ` — ${wahaStatus.status}` : ""}
            </p>
            {wahaStatus.detail && (
              <p className="text-xs opacity-80 font-mono">{wahaStatus.detail}</p>
            )}
          </div>
        </div>
      )}

      <Button
        variant="outline"
        size="sm"
        onClick={handleTest}
        disabled={testing || notConfigured}
        className="gap-1.5"
      >
        {testing
          ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Testing…</>
          : <><RefreshCw className="h-3.5 w-3.5" /> Test connection</>
        }
      </Button>

      <p className="text-xs text-muted-grey">
        WAHA is a self-hosted WhatsApp HTTP API. Set environment variables to configure.
        {" "}<span className="font-mono bg-rose-gold-blush text-rose-gold-deep rounded px-1 py-0.5 text-[11px]">WAHA_API_URL</span>
        {" "}<span className="font-mono bg-rose-gold-blush text-rose-gold-deep rounded px-1 py-0.5 text-[11px]">WAHA_SESSION</span>
        {" "}<span className="font-mono bg-rose-gold-blush text-rose-gold-deep rounded px-1 py-0.5 text-[11px]">WAHA_API_KEY</span>
      </p>
    </div>
  )
}

function ConfigRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-grey shrink-0">{label}</span>
      <span className="text-charcoal font-medium text-right truncate max-w-[200px]">{value}</span>
    </div>
  )
}
