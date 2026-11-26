"use client"

import { formatDistanceToNow, format } from "date-fns"
import { Clock, ChevronRight } from "lucide-react"
import { ActionTypeBadge } from "@/components/activity/ActionTypeBadge"
import { TableSkeleton } from "@/components/shared/LoadingSkeleton"
import { EmptyState } from "@/components/shared/EmptyState"
import { Badge } from "@/components/ui/badge"
import { Activity } from "lucide-react"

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

interface ActivityTableProps {
  logs: ActivityLog[]
  loading: boolean
  onSelectLog: (log: ActivityLog) => void
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  return text.slice(0, max).trimEnd() + "…"
}

function TimeCell({ dateString }: { dateString: string }) {
  const date = new Date(dateString)
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-charcoal">
        {format(date, "MMM d, yyyy")}
      </span>
      <span className="text-xs text-muted-grey flex items-center gap-1">
        <Clock className="h-3 w-3 inline-block" />
        {formatDistanceToNow(date, { addSuffix: true })}
      </span>
    </div>
  )
}

function UserCell({
  user,
}: {
  user?: { full_name: string; username: string; role: string } | null
}) {
  if (!user) {
    return <span className="text-xs text-muted-grey italic">System</span>
  }
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-charcoal">{user.full_name}</span>
      <span className="text-xs text-muted-grey">@{user.username}</span>
    </div>
  )
}

// Desktop table row
function TableRow({
  log,
  onClick,
}: {
  log: ActivityLog
  onClick: () => void
}) {
  return (
    <tr
      className="border-b border-rose-gold-border hover:bg-rose-gold-blush/40 cursor-pointer transition-colors group"
      onClick={onClick}
    >
      <td className="px-4 py-3 align-top">
        <TimeCell dateString={log.created_at} />
      </td>
      <td className="px-4 py-3 align-top">
        <UserCell user={log.user} />
      </td>
      <td className="px-4 py-3 align-top">
        <ActionTypeBadge actionType={log.action_type} />
      </td>
      <td className="px-4 py-3 align-top">
        <Badge variant="outline" className="text-xs">
          {log.entity_type}
        </Badge>
      </td>
      <td className="px-4 py-3 align-top max-w-xs">
        <span className="text-sm text-charcoal leading-snug">
          {truncate(log.description, 80)}
        </span>
      </td>
      <td className="px-4 py-3 align-top">
        <ChevronRight className="h-4 w-4 text-muted-grey opacity-0 group-hover:opacity-100 transition-opacity" />
      </td>
    </tr>
  )
}

// Mobile card
function MobileCard({
  log,
  onClick,
}: {
  log: ActivityLog
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className="w-full text-left rounded-xl border border-rose-gold-border bg-white p-4 hover:bg-rose-gold-blush/40 transition-colors active:bg-rose-gold-blush focus:outline-none focus:ring-2 focus:ring-rose-gold-primary focus:ring-offset-1"
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <ActionTypeBadge actionType={log.action_type} />
        <span className="text-xs text-muted-grey shrink-0">
          {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
        </span>
      </div>
      <p className="text-sm text-charcoal mb-2 leading-snug">
        {truncate(log.description, 80)}
      </p>
      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant="outline" className="text-xs">
          {log.entity_type}
        </Badge>
        {log.user && (
          <span className="text-xs text-muted-grey">
            {log.user.full_name}
          </span>
        )}
        <span className="text-xs text-muted-grey">
          {format(new Date(log.created_at), "MMM d, yyyy")}
        </span>
      </div>
    </button>
  )
}

export function ActivityTable({ logs, loading, onSelectLog }: ActivityTableProps) {
  if (loading) {
    return <TableSkeleton rows={8} />
  }

  if (logs.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title="No activity logs found"
        description="Try adjusting your filters or date range to find what you're looking for."
      />
    )
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block rounded-xl border border-rose-gold-border bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-rose-gold-border bg-rose-gold-ivory">
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-grey uppercase tracking-wide whitespace-nowrap">
                  Time
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-grey uppercase tracking-wide whitespace-nowrap">
                  User
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-grey uppercase tracking-wide whitespace-nowrap">
                  Action
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-grey uppercase tracking-wide whitespace-nowrap">
                  Entity
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-grey uppercase tracking-wide">
                  Description
                </th>
                <th className="px-4 py-3 w-8" />
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <TableRow
                  key={log.id}
                  log={log}
                  onClick={() => onSelectLog(log)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {logs.map((log) => (
          <MobileCard
            key={log.id}
            log={log}
            onClick={() => onSelectLog(log)}
          />
        ))}
      </div>
    </>
  )
}
