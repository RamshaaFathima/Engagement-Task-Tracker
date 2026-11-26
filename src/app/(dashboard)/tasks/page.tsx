"use client"

import { useState, useEffect, useCallback } from "react"
import { PageHeader } from "@/components/shared/PageHeader"
import { HeadingCard } from "@/components/tasks/HeadingCard"
import { EmptyState } from "@/components/shared/EmptyState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Search, Bookmark, SlidersHorizontal } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface Subtask {
  id: string
  title: string
  description?: string | null
  status: string
  due_date?: string | null
  task_id: string
  creator?: { full_name: string; username: string }
  updater?: { full_name: string; username: string } | null
  updated_at?: string
}

interface Task {
  id: string
  title: string
  description?: string | null
  status: string
  priority: string
  due_date?: string | null
  heading_id: string
  subtasks: Subtask[]
  creator?: { full_name: string; username: string }
  updater?: { full_name: string; username: string } | null
  updated_at?: string
}

interface Heading {
  id: string
  title: string
  description?: string | null
  display_order: number
  tasks: Task[]
}

type UserRole = "SUPERADMIN" | "ADMIN"

// Get user role from DOM/session - we'll pass it via a data attribute
async function getUserRole(): Promise<UserRole> {
  try {
    const res = await fetch("/api/me")
    if (res.ok) {
      const data = await res.json()
      return data.role
    }
  } catch {}
  return "ADMIN"
}

export default function TasksPage() {
  const [headings, setHeadings] = useState<Heading[]>([])
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<UserRole>("ADMIN")
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [headingsRes, tasksRes] = await Promise.all([
        fetch("/api/headings"),
        fetch("/api/tasks?limit=200"),
      ])

      const headingsData = await headingsRes.json()
      const tasksData = await tasksRes.json()

      if (headingsRes.ok && tasksRes.ok) {
        const tasksByHeading: Record<string, Task[]> = {}
        for (const task of tasksData.data) {
          if (!tasksByHeading[task.heading_id]) {
            tasksByHeading[task.heading_id] = []
          }
          tasksByHeading[task.heading_id].push(task)
        }

        const withTasks = headingsData.data.map((h: Heading) => ({
          ...h,
          tasks: tasksByHeading[h.id] ?? [],
        }))

        setHeadings(withTasks)
      }
    } catch {
      toast({ title: "Error", description: "Failed to load tasks", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    // Get role from session
    fetch("/api/me").then(r => r.json()).then(d => { if (d.role) setRole(d.role) }).catch(() => {})
  }, [fetchData])

  function handleTaskUpdate(task: Task) {
    setHeadings((prev) =>
      prev.map((h) => ({
        ...h,
        tasks: h.tasks.map((t) => (t.id === task.id ? task : t)),
      }))
    )
  }

  function handleTaskDelete(id: string) {
    setHeadings((prev) =>
      prev.map((h) => ({
        ...h,
        tasks: h.tasks.filter((t) => t.id !== id),
      }))
    )
  }

  function handleTaskCreate(task: Task) {
    setHeadings((prev) =>
      prev.map((h) =>
        h.id === task.heading_id
          ? { ...h, tasks: [...h.tasks, task] }
          : h
      )
    )
  }

  function handleHeadingArchive(id: string) {
    setHeadings((prev) => prev.filter((h) => h.id !== id))
  }

  // Filter logic
  const filteredHeadings = headings.map((h) => ({
    ...h,
    tasks: h.tasks.filter((t) => {
      const matchSearch =
        !search ||
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.description?.toLowerCase().includes(search.toLowerCase())
      const matchStatus = statusFilter === "all" || t.status === statusFilter
      const matchPriority = priorityFilter === "all" || t.priority === priorityFilter
      return matchSearch && matchStatus && matchPriority
    }),
  })).filter((h) => h.tasks.length > 0 || (!search && statusFilter === "all" && priorityFilter === "all"))

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-24" />
        </div>
        {[1, 2].map((i) => (
          <div key={i} className="rounded-xl border border-rose-gold-border bg-white p-4">
            <Skeleton className="h-5 w-48 mb-3" />
            <div className="space-y-2">
              {[1, 2, 3].map((j) => (
                <Skeleton key={j} className="h-16 rounded-lg" />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Task Management"
        description="Manage all wedding tasks and subtasks"
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-grey" />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9 w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="NOT_STARTED">Not Started</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="ON_HOLD">On Hold</SelectItem>
          </SelectContent>
        </Select>

        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="h-9 w-36">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="URGENT">Urgent</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredHeadings.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={headings.length === 0 ? "No headings yet" : "No tasks match your filters"}
          description={
            headings.length === 0
              ? role === "SUPERADMIN"
                ? "Create a heading to start organising tasks"
                : "No tasks have been set up yet"
              : "Try adjusting your search or filters"
          }
          action={
            role === "SUPERADMIN" && headings.length === 0 ? (
              <Button size="sm" onClick={() => window.location.href = "/headings"}>
                <Plus className="h-4 w-4" /> Create heading
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredHeadings.map((heading) => (
            <HeadingCard
              key={heading.id}
              heading={heading}
              allHeadings={headings.map((h) => ({ id: h.id, title: h.title }))}
              role={role}
              onHeadingArchive={handleHeadingArchive}
              onTaskUpdate={handleTaskUpdate}
              onTaskDelete={handleTaskDelete}
              onTaskCreate={handleTaskCreate}
            />
          ))}
        </div>
      )}
    </div>
  )
}
