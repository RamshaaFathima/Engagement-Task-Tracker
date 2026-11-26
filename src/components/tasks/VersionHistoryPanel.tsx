"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDateTime } from "@/lib/utils"
import { History, RotateCcw, Eye } from "lucide-react"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { toast } from "@/hooks/use-toast"
import { getInitials } from "@/lib/utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface Version {
  id: string
  version_number: number
  change_summary?: string | null
  changed_at: string
  previous_data: Record<string, unknown>
  changer: {
    full_name: string
    username: string
    role: string
  }
}

interface VersionHistoryPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  entityType: "TASK" | "SUBTASK"
  entityId: string
  taskId?: string
  entityTitle: string
  role: "SUPERADMIN" | "ADMIN"
  onRestored: () => void
}

export function VersionHistoryPanel({
  open,
  onOpenChange,
  entityType,
  entityId,
  taskId,
  entityTitle,
  role,
  onRestored,
}: VersionHistoryPanelProps) {
  const [versions, setVersions] = useState<Version[]>([])
  const [loading, setLoading] = useState(false)
  const [restoreTarget, setRestoreTarget] = useState<Version | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const fetchVersions = useCallback(async () => {
    setLoading(true)
    try {
      const url =
        entityType === "TASK"
          ? `/api/tasks/${entityId}/history`
          : `/api/subtasks/${entityId}/history`
      const res = await fetch(url)
      const data = await res.json()
      if (res.ok) setVersions(data.data)
    } catch {
      toast({ title: "Error", description: "Failed to load history", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [entityType, entityId])

  useEffect(() => {
    if (open) fetchVersions()
  }, [open, fetchVersions])

  async function handleRestore() {
    if (!restoreTarget) return
    const url =
      entityType === "TASK"
        ? `/api/tasks/${entityId}/history`
        : `/api/subtasks/${entityId}/history`

    const body =
      entityType === "TASK"
        ? { version_id: restoreTarget.id }
        : { version_id: restoreTarget.id, task_id: taskId }

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })

    if (res.ok) {
      toast({ title: "Version restored successfully" })
      onRestored()
      fetchVersions()
    } else {
      const data = await res.json()
      toast({ title: "Error", description: data.error, variant: "destructive" })
    }
    setRestoreTarget(null)
  }

  const renderField = (key: string, value: unknown) => {
    if (value === null || value === undefined) return "—"
    if (typeof value === "boolean") return value ? "Yes" : "No"
    if (key.includes("date") && value) {
      return new Date(value as string).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    }
    return String(value)
  }

  const SHOWN_FIELDS = ["title", "description", "status", "priority", "due_date"]

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2">
              <History className="h-5 w-5 text-rose-gold-primary" />
              Version History
            </SheetTitle>
            <p className="text-sm text-muted-grey truncate">{entityTitle}</p>
          </SheetHeader>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border border-rose-gold-border p-4">
                  <Skeleton className="h-4 w-1/3 mb-2" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              ))}
            </div>
          ) : versions.length === 0 ? (
            <div className="text-center py-12 text-muted-grey">
              <History className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No previous versions yet</p>
              <p className="text-xs mt-1">History is recorded when this {entityType.toLowerCase()} is edited</p>
            </div>
          ) : (
            <div className="space-y-3">
              {versions.map((version) => (
                <div
                  key={version.id}
                  className="rounded-xl border border-rose-gold-border bg-white overflow-hidden"
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="text-xs">
                            {getInitials(version.changer.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium text-charcoal">
                            {version.changer.full_name}
                          </p>
                          <p className="text-xs text-muted-grey">
                            @{version.changer.username}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs shrink-0">
                        v{version.version_number}
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-grey mt-2">
                      {formatDateTime(version.changed_at)}
                    </p>

                    {version.change_summary && (
                      <p className="text-xs text-charcoal mt-1 italic">
                        {version.change_summary}
                      </p>
                    )}

                    <div className="flex items-center gap-2 mt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() =>
                          setExpandedId(expandedId === version.id ? null : version.id)
                        }
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {expandedId === version.id ? "Hide" : "View"} snapshot
                      </Button>

                      {role === "SUPERADMIN" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => setRestoreTarget(version)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restore
                        </Button>
                      )}
                    </div>
                  </div>

                  {expandedId === version.id && (
                    <div className="border-t border-rose-gold-border bg-rose-gold-ivory p-4">
                      <p className="text-xs font-medium text-muted-grey mb-2">Snapshot (before this change):</p>
                      <div className="space-y-1.5">
                        {SHOWN_FIELDS.filter((f) => f in version.previous_data).map((field) => (
                          <div key={field} className="flex gap-2">
                            <span className="text-xs text-muted-grey capitalize w-20 shrink-0">
                              {field.replace("_", " ")}
                            </span>
                            <span className="text-xs text-charcoal">
                              {renderField(field, version.previous_data[field])}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={!!restoreTarget}
        onOpenChange={(open) => !open && setRestoreTarget(null)}
        title="Restore this version?"
        description={`This will restore version ${restoreTarget?.version_number} (from ${restoreTarget ? formatDateTime(restoreTarget.changed_at) : ""}). The current state will be saved as a new version. This cannot be undone.`}
        confirmLabel="Restore version"
        onConfirm={handleRestore}
      />
    </>
  )
}
