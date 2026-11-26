"use client"

import { useCallback, useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, Activity } from "lucide-react"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import {
  ActivityFilters,
  type ActivityFilterValues,
} from "@/components/activity/ActivityFilters"
import { ActivityTable } from "@/components/activity/ActivityTable"
import { ActivityLogDetail } from "@/components/activity/ActivityLogDetail"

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

interface ActivityApiResponse {
  logs: ActivityLog[]
  total: number
  page: number
  totalPages: number
}

interface UserOption {
  id: string
  full_name: string
  username: string
}

const LIMIT = 20

export default function ActivityPage() {
  const [role, setRole] = useState<string | null>(null)
  const [users, setUsers] = useState<UserOption[]>([])
  const [filters, setFilters] = useState<ActivityFilterValues>({})
  const [page, setPage] = useState(1)
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  const isSuperAdmin = role === "SUPERADMIN"

  // Fetch current user role on mount
  useEffect(() => {
    async function bootstrap() {
      try {
        const meRes = await fetch("/api/me")
        if (meRes.ok) {
          const me = await meRes.json()
          setRole(me.role ?? null)

          if (me.role === "SUPERADMIN") {
            const usersRes = await fetch("/api/users")
            if (usersRes.ok) {
              const data = await usersRes.json()
              // Handle both { users: [] } and direct array shapes
              const list: UserOption[] = Array.isArray(data)
                ? data
                : Array.isArray(data.users)
                ? data.users
                : []
              setUsers(list)
            }
          }
        }
      } catch {
        // non-fatal — role stays null, filters still work
      }
    }
    bootstrap()
  }, [])

  // Fetch activity logs whenever filters, page, or role change
  const fetchLogs = useCallback(async () => {
    if (role === null) return // wait until we know the role

    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set("page", String(page))
      params.set("limit", String(LIMIT))

      if (filters.search) params.set("search", filters.search)
      if (filters.userId && isSuperAdmin) params.set("user_id", filters.userId)
      if (filters.actionType) params.set("action_type", filters.actionType)
      if (filters.entityType) params.set("entity_type", filters.entityType)
      if (filters.startDate) params.set("date_from", filters.startDate)
      if (filters.endDate) params.set("date_to", filters.endDate)

      const res = await fetch(`/api/activity?${params.toString()}`)
      if (res.ok) {
        const data: ActivityApiResponse = await res.json()
        setLogs(data.logs ?? [])
        setTotal(data.total ?? 0)
        setTotalPages(data.totalPages ?? 1)
      } else {
        setLogs([])
      }
    } catch {
      setLogs([])
    } finally {
      setLoading(false)
    }
  }, [filters, page, role, isSuperAdmin])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  function handleFilter(newFilters: ActivityFilterValues) {
    setFilters(newFilters)
    setPage(1) // reset to first page on filter change
  }

  function handleSelectLog(log: ActivityLog) {
    setSelectedLog(log)
    setDetailOpen(true)
  }

  function handleCloseDetail() {
    setDetailOpen(false)
  }

  return (
    <div className="min-h-full bg-rose-gold-ivory">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <PageHeader
          title="Activity Logs"
          description={
            total > 0
              ? `${total.toLocaleString()} log${total !== 1 ? "s" : ""} found`
              : undefined
          }
          action={
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-gold-blush">
                <Activity className="h-4 w-4 text-rose-gold-primary" />
              </div>
            </div>
          }
        />

        {/* Filters — always show for SUPERADMIN; show limited version for ADMIN */}
        {role !== null && (
          <ActivityFilters
            isSuperAdmin={isSuperAdmin}
            users={users}
            onFilter={handleFilter}
            loading={loading}
          />
        )}

        {/* Table */}
        <ActivityTable
          logs={logs}
          loading={loading || role === null}
          onSelectLog={handleSelectLog}
        />

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="mt-5 flex items-center justify-between gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="gap-1.5"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <span className="text-sm text-muted-grey">
              Page{" "}
              <span className="font-semibold text-charcoal">{page}</span>
              {" "}of{" "}
              <span className="font-semibold text-charcoal">{totalPages}</span>
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="gap-1.5"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Log detail sheet */}
        <ActivityLogDetail
          log={selectedLog}
          open={detailOpen}
          onClose={handleCloseDetail}
        />
      </div>
    </div>
  )
}
