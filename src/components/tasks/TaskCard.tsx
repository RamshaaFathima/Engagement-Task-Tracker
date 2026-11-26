"use client"

import { useState } from "react"
import { StatusBadge } from "./StatusBadge"
import { PriorityBadge } from "./PriorityBadge"
import { SubtaskRow } from "./SubtaskRow"
import { SubtaskForm } from "./SubtaskForm"
import { TaskForm } from "./TaskForm"
import { VersionHistoryPanel } from "./VersionHistoryPanel"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  Trash2,
  Plus,
  History,
  Calendar,
  User,
} from "lucide-react"
import { formatDate, formatRelative, isOverdue, cn } from "@/lib/utils"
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
}

interface TaskCardProps {
  task: Task
  headings: Heading[]
  role: "SUPERADMIN" | "ADMIN"
  onUpdate: (task: Task) => void
  onDelete: (id: string) => void
}

export function TaskCard({ task, headings, role, onUpdate, onDelete }: TaskCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [addSubtaskOpen, setAddSubtaskOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [localSubtasks, setLocalSubtasks] = useState<Subtask[]>(task.subtasks)

  const completedCount = localSubtasks.filter((s) => s.status === "COMPLETED").length
  const totalSubtasks = localSubtasks.length
  const completionPct = totalSubtasks > 0 ? Math.round((completedCount / totalSubtasks) * 100) : 0

  async function handleDelete() {
    const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" })
    if (res.ok) {
      toast({ title: "Task archived" })
      onDelete(task.id)
    } else {
      const data = await res.json()
      toast({ title: "Error", description: data.error, variant: "destructive" })
    }
  }

  function handleSubtaskAdded(subtask: Subtask) {
    setLocalSubtasks((prev) => [...prev, subtask])
    if (!expanded) setExpanded(true)
  }

  function handleSubtaskUpdated(updated: Subtask) {
    setLocalSubtasks((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    )
  }

  function handleSubtaskDeleted(id: string) {
    setLocalSubtasks((prev) => prev.filter((s) => s.id !== id))
  }

  return (
    <>
      <div className={cn(
        "rounded-xl border bg-white transition-shadow hover:shadow-sm",
        task.status === "COMPLETED" ? "border-green-100" : "border-rose-gold-border",
        isOverdue(task.due_date) && task.status !== "COMPLETED" && "border-red-200"
      )}>
        {/* Task header */}
        <div className="p-4">
          <div className="flex items-start gap-3">
            <button
              onClick={() => setExpanded((v) => !v)}
              className="mt-0.5 shrink-0 text-muted-grey hover:text-charcoal transition-colors min-h-[44px] min-w-[24px] flex items-start justify-center"
            >
              {expanded ? (
                <ChevronDown className="h-4 w-4 mt-0.5" />
              ) : (
                <ChevronRight className="h-4 w-4 mt-0.5" />
              )}
            </button>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h3 className={cn(
                  "text-sm font-medium text-charcoal",
                  task.status === "COMPLETED" && "line-through text-muted-grey"
                )}>
                  {task.title}
                </h3>
                <StatusBadge status={task.status as any} />
                <PriorityBadge priority={task.priority as any} />
              </div>

              {task.description && !expanded && (
                <p className="text-xs text-muted-grey truncate mb-1">{task.description}</p>
              )}

              <div className="flex flex-wrap items-center gap-3 mt-1.5">
                {task.due_date && (
                  <span className={cn(
                    "flex items-center gap-1 text-xs",
                    isOverdue(task.due_date) && task.status !== "COMPLETED"
                      ? "text-red-600"
                      : "text-muted-grey"
                  )}>
                    <Calendar className="h-3 w-3" />
                    {formatDate(task.due_date)}
                  </span>
                )}

                {totalSubtasks > 0 && (
                  <span className="text-xs text-muted-grey">
                    {completedCount}/{totalSubtasks} subtasks
                  </span>
                )}

                {task.updater && (
                  <span className="flex items-center gap-1 text-xs text-muted-grey hidden sm:flex">
                    <User className="h-3 w-3" />
                    {task.updater.full_name} · {formatRelative(task.updated_at)}
                  </span>
                )}
              </div>

              {totalSubtasks > 0 && (
                <div className="mt-2">
                  <Progress value={completionPct} className="h-1" />
                </div>
              )}
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setEditOpen(true)}>
                  <Pencil className="h-4 w-4" /> Edit task
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setAddSubtaskOpen(true); setExpanded(true) }}>
                  <Plus className="h-4 w-4" /> Add subtask
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setHistoryOpen(true)}>
                  <History className="h-4 w-4" /> View history
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setDeleteOpen(true)}
                  className="text-red-600 focus:text-red-700 focus:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" /> Archive task
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Expanded content */}
        {expanded && (
          <div className="border-t border-rose-gold-border">
            {task.description && (
              <div className="px-4 py-3 bg-rose-gold-ivory">
                <p className="text-sm text-charcoal">{task.description}</p>
              </div>
            )}

            {localSubtasks.length > 0 && (
              <div className="px-3 py-2 space-y-0.5">
                {localSubtasks.map((subtask) => (
                  <SubtaskRow
                    key={subtask.id}
                    subtask={subtask}
                    role={role}
                    onUpdate={handleSubtaskUpdated}
                    onDelete={handleSubtaskDeleted}
                  />
                ))}
              </div>
            )}

            <div className="px-4 pb-3 pt-1">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-muted-grey hover:text-rose-gold-primary h-8"
                onClick={() => setAddSubtaskOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Add subtask
              </Button>
            </div>
          </div>
        )}
      </div>

      <TaskForm
        open={editOpen}
        onOpenChange={setEditOpen}
        headings={headings}
        task={task as any}
        onSuccess={(updated) => onUpdate(updated as Task)}
      />

      <SubtaskForm
        open={addSubtaskOpen}
        onOpenChange={setAddSubtaskOpen}
        taskId={task.id}
        onSuccess={(st) => handleSubtaskAdded(st as Subtask)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Archive task?"
        description={`"${task.title}" and all its subtasks will be archived.`}
        confirmLabel="Archive"
        variant="destructive"
        onConfirm={handleDelete}
      />

      <VersionHistoryPanel
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        entityType="TASK"
        entityId={task.id}
        entityTitle={task.title}
        role={role}
        onRestored={async () => {
          const res = await fetch(`/api/tasks/${task.id}`)
          const data = await res.json()
          if (res.ok) onUpdate(data.data)
        }}
      />
    </>
  )
}
