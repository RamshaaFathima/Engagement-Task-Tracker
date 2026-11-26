"use client"

import { format } from "date-fns"
import { Monitor, Hash, MapPin, User, Clock, Tag } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ActionTypeBadge } from "@/components/activity/ActionTypeBadge"
import { RoleBadge } from "@/components/shared/RoleBadge"

interface ActivityLog {
  id: string
  user_id: string | null
  action_type: string
  entity_type: string
  entity_id: string | null
  description: string
  metadata: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
  user?: { full_name: string; username: string; role: string } | null
}

interface ActivityLogDetailProps {
  log: ActivityLog | null
  open: boolean
  onClose: () => void
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ElementType
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-3">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-rose-gold-blush">
        <Icon className="h-3.5 w-3.5 text-rose-gold-primary" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-grey mb-0.5">{label}</p>
        <div className="text-sm text-charcoal break-words">{children}</div>
      </div>
    </div>
  )
}

export function ActivityLogDetail({ log, open, onClose }: ActivityLogDetailProps) {
  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-rose-gold-border shrink-0">
          <SheetTitle className="text-base">Activity Detail</SheetTitle>
          <SheetDescription className="sr-only">
            Full details for this activity log entry
          </SheetDescription>
        </SheetHeader>

        {log ? (
          <ScrollArea className="flex-1 min-h-0">
            <div className="px-6 py-5 space-y-5">
              {/* Action + Entity badges */}
              <div className="flex flex-wrap gap-2 items-center">
                <ActionTypeBadge actionType={log.action_type} />
                <Badge variant="outline" className="text-xs">
                  {log.entity_type}
                </Badge>
              </div>

              {/* Description */}
              <div className="rounded-lg bg-rose-gold-blush px-4 py-3">
                <p className="text-sm text-charcoal leading-relaxed">
                  {log.description}
                </p>
              </div>

              <Separator className="bg-rose-gold-border" />

              <div className="space-y-4">
                {/* User info */}
                <DetailRow icon={User} label="User">
                  {log.user ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{log.user.full_name}</span>
                      <span className="text-muted-grey text-xs">
                        @{log.user.username}
                      </span>
                      <RoleBadge
                        role={log.user.role as "SUPERADMIN" | "ADMIN"}
                      />
                    </div>
                  ) : (
                    <span className="text-muted-grey italic">System</span>
                  )}
                </DetailRow>

                {/* Timestamp */}
                <DetailRow icon={Clock} label="Timestamp">
                  <span>
                    {format(new Date(log.created_at), "MMM d, yyyy 'at' h:mm:ss a")}
                  </span>
                </DetailRow>

                {/* IP address */}
                {log.ip_address && (
                  <DetailRow icon={MapPin} label="IP Address">
                    <span className="font-mono text-xs">{log.ip_address}</span>
                  </DetailRow>
                )}

                {/* Entity ID */}
                {log.entity_id && (
                  <DetailRow icon={Hash} label="Entity ID">
                    <span className="font-mono text-xs break-all">
                      {log.entity_id}
                    </span>
                  </DetailRow>
                )}

                {/* Log ID */}
                <DetailRow icon={Tag} label="Log ID">
                  <span className="font-mono text-xs break-all text-muted-grey">
                    {log.id}
                  </span>
                </DetailRow>
              </div>

              {/* Metadata */}
              {log.metadata && Object.keys(log.metadata).length > 0 && (
                <>
                  <Separator className="bg-rose-gold-border" />
                  <div>
                    <div className="flex items-center gap-2 mb-2.5">
                      <Monitor className="h-3.5 w-3.5 text-muted-grey" />
                      <p className="text-xs font-medium text-muted-grey uppercase tracking-wide">
                        Metadata
                      </p>
                    </div>
                    <pre className="rounded-lg border border-rose-gold-border bg-rose-gold-ivory px-4 py-3 text-xs text-charcoal overflow-x-auto leading-relaxed whitespace-pre-wrap break-words">
                      {JSON.stringify(log.metadata, null, 2)}
                    </pre>
                  </div>
                </>
              )}
            </div>
          </ScrollArea>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-sm text-muted-grey">No log selected.</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
