"use client"

import { useState, useEffect, useCallback } from "react"
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { PageHeader } from "@/components/shared/PageHeader"
import { HeadingCard } from "@/components/tasks/HeadingCard"
import { TaskCard } from "@/components/tasks/TaskCard"
import { EmptyState } from "@/components/shared/EmptyState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Search, Bookmark, User } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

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
  display_order?: number
  subtasks: Subtask[]
  creator?: { full_name: string; username: string }
  updater?: { full_name: string; username: string } | null
  updated_at?: string
  assigned_to?: string | null
  assignee?: { id: string; full_name: string; username: string } | null
  scheduled_time?: string | null
  reminder_minutes?: number | null
}

interface Heading {
  id: string
  title: string
  description?: string | null
  display_order: number
  tasks: Task[]
}

type UserRole = "SUPERADMIN" | "ADMIN"

// Sortable wrapper for each HeadingCard
function SortableHeadingCard({
  heading,
  allHeadings,
  role,
  currentUserId,
  assignableUsers,
  onHeadingArchive,
  onTaskUpdate,
  onTaskDelete,
  onTaskCreate,
}: {
  heading: Heading
  allHeadings: { id: string; title: string }[]
  role: UserRole
  currentUserId: string
  assignableUsers: { id: string; full_name: string; username: string }[]
  onHeadingArchive: (id: string) => void
  onTaskUpdate: (task: Task) => void
  onTaskDelete: (id: string) => void
  onTaskCreate: (task: Task) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: heading.id })
  const style = { transform: CSS.Transform.toString(transform), transition }

  return (
    <div ref={setNodeRef} style={style}>
      <HeadingCard
        heading={heading}
        allHeadings={allHeadings}
        role={role}
        currentUserId={currentUserId}
        dragListeners={role === "SUPERADMIN" ? listeners : undefined}
        dragAttributes={role === "SUPERADMIN" ? attributes : undefined}
        isDragging={isDragging}
        onHeadingArchive={onHeadingArchive}
        onTaskUpdate={onTaskUpdate}
        onTaskDelete={onTaskDelete}
        onTaskCreate={onTaskCreate}
      />
    </div>
  )
}

export default function TasksPage() {
  const [headings, setHeadings] = useState<Heading[]>([])
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<UserRole>("ADMIN")
  const [currentUserId, setCurrentUserId] = useState("")
  const [search, setSearch] = useState("")
  const [assignedToMe, setAssignedToMe] = useState(false)
  const [assignableUsers, setAssignableUsers] = useState<{ id: string; full_name: string; username: string }[]>([])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  )

  const saveHeadingOrder = useCallback(async (ordered: Heading[]) => {
    try {
      await fetch("/api/headings/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headings: ordered.map((h, i) => ({ id: h.id, display_order: i })),
        }),
      })
    } catch {
      // silent — order re-syncs on next fetch
    }
  }, [])

  function handleHeadingDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setHeadings((prev) => {
      const oldIndex = prev.findIndex((h) => h.id === active.id)
      const newIndex = prev.findIndex((h) => h.id === over.id)
      const reordered = arrayMove(prev, oldIndex, newIndex)
      saveHeadingOrder(reordered)
      return reordered
    })
  }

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
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.role) setRole(d.role)
        if (d.id) setCurrentUserId(d.id)
      })
      .catch(() => {})
    fetch("/api/users/assignable")
      .then((r) => r.json())
      .then((d) => { if (d.data) setAssignableUsers(d.data) })
      .catch(() => {})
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

  // When searching: flat list of matching tasks across all headings
  const searchQuery = search.trim().toLowerCase()
  const flatSearchResults = searchQuery
    ? headings.flatMap((h) =>
        h.tasks
          .filter((t) => {
            const matchSearch =
              t.title.toLowerCase().includes(searchQuery) ||
              (t.description?.toLowerCase().includes(searchQuery) ?? false)
            const matchAssigned = !assignedToMe || t.assigned_to === currentUserId
            return matchSearch && matchAssigned
          })
          .map((t) => ({ task: t, headingTitle: h.title }))
      )
    : []

  // When not searching: grouped view filtered by assigned-to-me only
  const filteredHeadings = headings.map((h) => ({
    ...h,
    tasks: h.tasks.filter((t) => !assignedToMe || t.assigned_to === currentUserId),
  })).filter((h) => h.tasks.length > 0 || !assignedToMe)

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

      {/* Global filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-grey" />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        {currentUserId && (
          <button
            onClick={() => setAssignedToMe((v) => !v)}
            className={cn(
              "flex items-center gap-1.5 h-9 px-3 rounded-lg border text-sm transition-colors",
              assignedToMe
                ? "bg-rose-gold-primary text-white border-rose-gold-primary font-medium"
                : "bg-white text-muted-grey border-rose-gold-border hover:border-rose-gold-primary hover:text-charcoal"
            )}
          >
            <User className="h-3.5 w-3.5" />
            Assigned to me
          </button>
        )}
      </div>

      {searchQuery ? (
        flatSearchResults.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No tasks found"
            description={`No tasks match "${search}"`}
          />
        ) : (
          <div className="space-y-1.5">
            <p className="text-xs text-muted-grey px-1">
              {flatSearchResults.length} result{flatSearchResults.length !== 1 ? "s" : ""} for &ldquo;{search}&rdquo;
            </p>
            {flatSearchResults.map(({ task, headingTitle }) => (
              <div key={task.id}>
                <p className="text-xs text-muted-grey mb-1 pl-1 flex items-center gap-1">
                  <Bookmark className="h-3 w-3" />
                  {headingTitle}
                </p>
                <TaskCard
                  task={task}
                  headings={headings.map((h) => ({ id: h.id, title: h.title }))}
                  role={role}
                  currentUserId={currentUserId}
                  assignableUsers={assignableUsers}
                  onUpdate={handleTaskUpdate}
                  onDelete={handleTaskDelete}
                />
              </div>
            ))}
          </div>
        )
      ) : filteredHeadings.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={headings.length === 0 ? "No headings yet" : "No tasks assigned to you"}
          description={
            headings.length === 0
              ? role === "SUPERADMIN"
                ? "Create a heading to start organising tasks"
                : "No tasks have been set up yet"
              : "No tasks are currently assigned to you"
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
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleHeadingDragEnd}
        >
          <SortableContext
            items={filteredHeadings.map((h) => h.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-4">
              {filteredHeadings.map((heading) => (
                <SortableHeadingCard
                  key={heading.id}
                  heading={heading}
                  allHeadings={headings.map((h) => ({ id: h.id, title: h.title }))}
                  role={role}
                  currentUserId={currentUserId}
                  assignableUsers={assignableUsers}
                  onHeadingArchive={handleHeadingArchive}
                  onTaskUpdate={handleTaskUpdate}
                  onTaskDelete={handleTaskDelete}
                  onTaskCreate={handleTaskCreate}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  )
}
