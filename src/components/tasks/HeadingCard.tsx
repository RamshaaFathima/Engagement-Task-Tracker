"use client"

import { useState } from "react"
import { TaskCard } from "./TaskCard"
import { TaskForm } from "./TaskForm"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { EmptyState } from "@/components/shared/EmptyState"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  Archive,
  Plus,
  CheckSquare,
} from "lucide-react"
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
  subtasks: Subtask[]
  creator?: { full_name: string; username: string }
  updater?: { full_name: string; username: string } | null
  updated_at?: string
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
  onHeadingEdit?: () => void
  onHeadingArchive?: (id: string) => void
  onTaskUpdate: (task: Task) => void
  onTaskDelete: (id: string) => void
  onTaskCreate: (task: Task) => void
}

export function HeadingCard({
  heading,
  allHeadings,
  role,
  onHeadingEdit,
  onHeadingArchive,
  onTaskUpdate,
  onTaskDelete,
  onTaskCreate,
}: HeadingCardProps) {
  const [expanded, setExpanded] = useState(true)
  const [createTaskOpen, setCreateTaskOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)

  const completedCount = heading.tasks.filter((t) => t.status === "COMPLETED").length
  const totalTasks = heading.tasks.length
  const completionPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0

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
      <div className="rounded-xl border border-rose-gold-border bg-white shadow-sm overflow-hidden">
        {/* Heading header */}
        <div className="flex items-center gap-3 p-4 bg-rose-gold-blush/40">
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
                {totalTasks} task{totalTasks !== 1 ? "s" : ""}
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

        {/* Tasks */}
        {expanded && (
          <div className="p-3 space-y-2">
            {heading.tasks.length === 0 ? (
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
            ) : (
              heading.tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  headings={allHeadings}
                  role={role}
                  onUpdate={onTaskUpdate}
                  onDelete={onTaskDelete}
                />
              ))
            )}
          </div>
        )}
      </div>

      <TaskForm
        open={createTaskOpen}
        onOpenChange={setCreateTaskOpen}
        headings={allHeadings}
        defaultHeadingId={heading.id}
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
