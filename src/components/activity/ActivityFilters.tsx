"use client"

import { useEffect, useRef, useState } from "react"
import { Search, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export interface ActivityFilterValues {
  userId?: string
  actionType?: string
  entityType?: string
  startDate?: string
  endDate?: string
  search?: string
}

interface ActivityFiltersProps {
  isSuperAdmin: boolean
  users: { id: string; full_name: string; username: string }[]
  onFilter: (filters: ActivityFilterValues) => void
  loading?: boolean
}

const ACTION_TYPE_OPTIONS = [
  { value: "ALL", label: "All Actions" },
  { value: "LOGIN_SUCCESS", label: "Login Success" },
  { value: "LOGIN_FAILED", label: "Login Failed" },
  { value: "LOGOUT", label: "Logout" },
  { value: "TASK_CREATED", label: "Task Created" },
  { value: "TASK_UPDATED", label: "Task Updated" },
  { value: "TASK_ARCHIVED", label: "Task Archived" },
  { value: "SUBTASK_CREATED", label: "Subtask Created" },
  { value: "SUBTASK_UPDATED", label: "Subtask Updated" },
  { value: "SUBTASK_ARCHIVED", label: "Subtask Archived" },
  { value: "HEADING_CREATED", label: "Heading Created" },
  { value: "HEADING_UPDATED", label: "Heading Updated" },
  { value: "HEADING_ARCHIVED", label: "Heading Archived" },
  { value: "USER_CREATED", label: "User Created" },
  { value: "USER_UPDATED", label: "User Updated" },
  { value: "PASSWORD_CHANGED", label: "Password Changed" },
  { value: "PASSWORD_RESET", label: "Password Reset" },
]

const ENTITY_TYPE_OPTIONS = [
  { value: "ALL", label: "All Entities" },
  { value: "AUTH", label: "Auth" },
  { value: "TASK", label: "Task" },
  { value: "SUBTASK", label: "Subtask" },
  { value: "HEADING", label: "Heading" },
  { value: "USER", label: "User" },
]

export function ActivityFilters({
  isSuperAdmin,
  users,
  onFilter,
  loading = false,
}: ActivityFiltersProps) {
  const [search, setSearch] = useState("")
  const [userId, setUserId] = useState("ALL")
  const [actionType, setActionType] = useState("ALL")
  const [entityType, setEntityType] = useState("ALL")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function buildFilters(overrides?: Partial<ActivityFilterValues>): ActivityFilterValues {
    const base: ActivityFilterValues = {
      search: search || undefined,
      userId: userId !== "ALL" ? userId : undefined,
      actionType: actionType !== "ALL" ? actionType : undefined,
      entityType: entityType !== "ALL" ? entityType : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    }
    return { ...base, ...overrides }
  }

  // Debounce search input
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      onFilter(buildFilters({ search: search || undefined }))
    }, 400)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  function handleSelectChange(
    field: "userId" | "actionType" | "entityType",
    value: string
  ) {
    if (field === "userId") setUserId(value)
    if (field === "actionType") setActionType(value)
    if (field === "entityType") setEntityType(value)

    onFilter(
      buildFilters({
        [field]: value !== "ALL" ? value : undefined,
      })
    )
  }

  function handleDateChange(field: "startDate" | "endDate", value: string) {
    if (field === "startDate") setStartDate(value)
    if (field === "endDate") setEndDate(value)
    onFilter(buildFilters({ [field]: value || undefined }))
  }

  function handleClear() {
    setSearch("")
    setUserId("ALL")
    setActionType("ALL")
    setEntityType("ALL")
    setStartDate("")
    setEndDate("")
    onFilter({})
  }

  const hasActiveFilters =
    !!search ||
    userId !== "ALL" ||
    actionType !== "ALL" ||
    entityType !== "ALL" ||
    !!startDate ||
    !!endDate

  return (
    <div className="rounded-xl border border-rose-gold-border bg-white p-4 mb-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {/* Search */}
        <div className="sm:col-span-2 lg:col-span-1 xl:col-span-1">
          <Label className="text-xs font-medium text-muted-grey mb-1.5 block">
            Search
          </Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-grey pointer-events-none" />
            <Input
              placeholder="Search descriptions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              disabled={loading}
            />
          </div>
        </div>

        {/* User select — SUPERADMIN only */}
        {isSuperAdmin && (
          <div>
            <Label className="text-xs font-medium text-muted-grey mb-1.5 block">
              User
            </Label>
            <Select
              value={userId}
              onValueChange={(v) => handleSelectChange("userId", v)}
              disabled={loading}
            >
              <SelectTrigger>
                <SelectValue placeholder="All users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Users</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.full_name}
                    <span className="ml-1 text-muted-grey text-xs">
                      @{u.username}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Action type */}
        <div>
          <Label className="text-xs font-medium text-muted-grey mb-1.5 block">
            Action
          </Label>
          <Select
            value={actionType}
            onValueChange={(v) => handleSelectChange("actionType", v)}
            disabled={loading}
          >
            <SelectTrigger>
              <SelectValue placeholder="All actions" />
            </SelectTrigger>
            <SelectContent>
              {ACTION_TYPE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Entity type */}
        <div>
          <Label className="text-xs font-medium text-muted-grey mb-1.5 block">
            Entity
          </Label>
          <Select
            value={entityType}
            onValueChange={(v) => handleSelectChange("entityType", v)}
            disabled={loading}
          >
            <SelectTrigger>
              <SelectValue placeholder="All entities" />
            </SelectTrigger>
            <SelectContent>
              {ENTITY_TYPE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Start date */}
        <div>
          <Label className="text-xs font-medium text-muted-grey mb-1.5 block">
            From
          </Label>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => handleDateChange("startDate", e.target.value)}
            disabled={loading}
            max={endDate || undefined}
          />
        </div>

        {/* End date */}
        <div>
          <Label className="text-xs font-medium text-muted-grey mb-1.5 block">
            To
          </Label>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => handleDateChange("endDate", e.target.value)}
            disabled={loading}
            min={startDate || undefined}
          />
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mt-3 flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            disabled={loading}
            className="text-muted-grey hover:text-rose-gold-deep gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            Clear Filters
          </Button>
        </div>
      )}
    </div>
  )
}
