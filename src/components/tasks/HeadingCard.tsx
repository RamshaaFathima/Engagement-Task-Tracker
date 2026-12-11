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
import { TaskCard } from "./TaskCard"
import { TaskForm } from "./TaskForm"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { EmptyState } from "@/components/shared/EmptyState"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  Archive,
  Plus,
  CheckSquare,
  GripVertical,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import type { DraggableAttributes } from "@dnd-kit/core"
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SyntheticListenerMap = Record<string, any>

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
  reminder_offset?: string | null
}

interface AssignableUser {
  id: string
  full_name: string
  username: string
}

interface Heading {
  id: string
  title: string
  description?: string | null
}

interface HeadingCardProps {
  heading: Heading & { tasks: Task[] }
  allHeadings: Heading[]
  role: "SUPERADMIN" | "ADMIN"
  currentUserId?: string
  dragListeners?: SyntheticListenerMap
  dragAttributes?: DraggableAttributes
  isDragging?: boolean
  onHeadingEdit?: () => void
  onHeadingArchive?: (id: string) => void
  onTaskUpdate: (task: Task) => void
  onTaskDelete: (id: string) => void
  onTaskCreate: (task: Task) => void
}

// Sortable wrapper for each TaskCard
function SortableTaskCard({
  task,
  headings,
  role,
  currentUserId,
  assignableUsers,
  onUpdate,
  onDelete,
}: {
  task: Task
  headings: Heading[]
  role: "SUPERADMIN" | "ADMIN"
  currentUserId?: string
  assignableUsers: AssignableUser[]
  onUpdate: (task: Task) => void
  onDelete: (id: string) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <TaskCard
        task={task}
        headings={headings}
        role={role}
        currentUserId={currentUserId}
        assignableUsers={assignableUsers}
        dragListeners={listeners}
        dragAttributes={attributes}
        isDragging={isDragging}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    </div>
  )
}

export function HeadingCard({
  heading,
  allHeadings,
  role,
  currentUserId,
  dragListeners,
  dragAttributes,
  isDragging,
  onHeadingEdit,
  onHeadingArchive,
  onTaskUpdate,
  onTaskDelete,
  onTaskCreate,
}: HeadingCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [createTaskOpen, setCreateTaskOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [localStatus, setLocalStatus] = useState("all")
  const [localPriority, setLocalPriority] = useState("all")
  const [assignableUsers, setAssignableUsers] = useState<AssignableUser[]>([])
  // Local ordered task list for optimistic drag-and-drop
  const [orderedTasks, setOrderedTasks] = useState<Task[]>(heading.tasks)

  // Sync when parent updates tasks (e.g. after create/update/delete)
  useEffect(() => {
    setOrderedTasks(heading.tasks)
  }, [heading.tasks])

  // Fetch assignable users once on mount
  useEffect(() => {
    fetch("/api/users/assignable")
      .then((r) => r.json())
      .then((d) => { if (d.data) setAssignableUsers(d.data) })
      .catch(() => {})
  }, [])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  )

  const saveOrder = useCallback(async (tasks: Task[]) => {
    try {
      await fetch("/api/tasks/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks: tasks.map((t, i) => ({ id: t.id, display_order: i })),
        }),
      })
    } catch {
      // silent — order will re-sync on next fetch
    }
  }, [])

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    setOrderedTasks((prev) => {
      const oldIndex = prev.findIndex((t) => t.id === active.id)
      const newIndex = prev.findIndex((t) => t.id === over.id)
      const reordered = arrayMove(prev, oldIndex, newIndex)
      saveOrder(reordered)
      return reordered
    })
  }

  const completedCount = orderedTasks.filter((t) => t.status === "COMPLETED").length
  const totalTasks = orderedTasks.length
  const completionPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0

  const visibleTasks = orderedTasks.filter((t) => {
    const matchStatus = localStatus === "all" || t.status === localStatus
    const matchPriority = localPriority === "all" || t.priority === localPriority
    return matchStatus && matchPriority
  })

  const isFiltered = localStatus !== "all" || localPriority !== "all"

  async function handleArchive() {
    const res = await fetch(`/api/headings/${heading.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_archived: true }),
    })
    if (res.ok) {
      toast({ title: "Heading archived" })
      onHeadingArchive?.(heading.id)
    } else {
      const data = await res.json()
      toast({ title: "Error", description: data.error, variant: "destructive" })
    }
  }

  return (
    <>
      <div className={cn(
        "rounded-xl border border-rose-gold-border bg-white shadow-sm overflow-hidden",
        isDragging && "opacity-50 ring-2 ring-rose-gold-primary"
      )}>
        {/* Heading header */}
        <div className="flex items-center gap-3 p-4 bg-rose-gold-blush/40">
          {dragListeners && (
            <button
              {...dragListeners}
              {...dragAttributes}
              className="touch-none cursor-grab active:cursor-grabbing shrink-0 text-muted-grey hover:text-charcoal min-h-[44px] flex items-center"
              tabIndex={-1}
              aria-label="Drag to reorder heading"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="shrink-0 text-rose-gold-deep hover:text-rose-gold-primary transition-colors min-h-[44px] min-w-[24px] flex items-center"
          >
            {expanded ? (
              <ChevronDown className="h-5 w-5" />
            ) : (
              <ChevronRight className="h-5 w-5" />
            )}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-charcoal truncate">
                {heading.title}
              </h2>
              <span className="text-xs text-muted-grey bg-white rounded-full px-2 py-0.5 border border-rose-gold-border shrink-0">
                {isFiltered
                  ? `${visibleTasks.length} of ${totalTasks}`
                  : `${totalTasks} task${totalTasks !== 1 ? "s" : ""}`}
              </span>
            </div>
            {heading.description && (
              <p className="text-xs text-muted-grey mt-0.5 truncate">{heading.description}</p>
            )}
            {totalTasks > 0 && (
              <div className="flex items-center gap-2 mt-1.5">
                <Progress value={completionPct} className="h-1 flex-1 max-w-[120px]" />
                <span className="text-xs text-muted-grey">{completionPct}%</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 text-xs hidden sm:flex"
              onClick={() => setCreateTaskOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Add task
            </Button>

            {role === "SUPERADMIN" && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setCreateTaskOpen(true)}>
                    <Plus className="h-4 w-4" /> Add task
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onHeadingEdit}>
                    <Pencil className="h-4 w-4" /> Edit heading
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setArchiveOpen(true)}
                    className="text-red-600 focus:text-red-700 focus:bg-red-50"
                  >
                    <Archive className="h-4 w-4" /> Archive heading
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {role === "ADMIN" && (
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 sm:hidden"
                onClick={() => setCreateTaskOpen(true)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Per-heading filter bar */}
        {expanded && totalTasks > 0 && (
          <div className="px-4 py-2 border-b border-rose-gold-border/50 bg-white flex flex-wrap items-center gap-2">
            <Select value={localStatus} onValueChange={setLocalStatus}>
              <SelectTrigger className="h-7 w-36 text-xs border-rose-gold-border">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="NOT_STARTED">Not Started</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="ON_HOLD">On Hold</SelectItem>
              </SelectContent>
            </Select>

            <Select value={localPriority} onValueChange={setLocalPriority}>
              <SelectTrigger className="h-7 w-36 text-xs border-rose-gold-border">
                <SelectValue placeholder="All priorities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All priorities</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="URGENT">Urgent</SelectItem>
              </SelectContent>
            </Select>

            {isFiltered && (
              <button
                onClick={() => { setLocalStatus("all"); setLocalPriority("all") }}
                className="text-xs text-rose-gold-primary hover:underline ml-auto"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Tasks with drag-and-drop */}
        {expanded && (
          <div className="p-3 space-y-2">
            {totalTasks === 0 ? (
              <div className="py-6">
                <EmptyState
                  icon={CheckSquare}
                  title="No tasks yet"
                  description="Add the first task to this heading"
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setCreateTaskOpen(true)}
                    >
                      <Plus className="h-4 w-4" /> Add task
                    </Button>
                  }
                />
              </div>
            ) : visibleTasks.length === 0 ? (
              <div className="py-4 text-center text-sm text-muted-grey">
                No tasks match the current filters.{" "}
                <button
                  onClick={() => { setLocalStatus("all"); setLocalPriority("all") }}
                  className="text-rose-gold-primary hover:underline"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={visibleTasks.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {visibleTasks.map((task) => (
                    <SortableTaskCard
                      key={task.id}
                      task={task}
                      headings={allHeadings}
                      role={role}
                      currentUserId={currentUserId}
                      assignableUsers={assignableUsers}
                      onUpdate={onTaskUpdate}
                      onDelete={onTaskDelete}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            )}
          </div>
        )}
      </div>

      <TaskForm
        open={createTaskOpen}
        onOpenChange={setCreateTaskOpen}
        headings={allHeadings}
        defaultHeadingId={heading.id}
        currentUserId={currentUserId}
        onSuccess={(task) => onTaskCreate(task as Task)}
      />

      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title="Archive heading?"
        description={`Archive "${heading.title}"? All tasks must be archived first.`}
        confirmLabel="Archive"
        variant="destructive"
        onConfirm={handleArchive}
      />
    </>
  )
}
