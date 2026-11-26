"use client"

import { useState } from "react"
import { StatusBadge } from "./StatusBadge"
import { formatDate, isOverdue, cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Pencil, Trash2, History } from "lucide-react"
import { SubtaskForm } from "./SubtaskForm"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { VersionHistoryPanel } from "./VersionHistoryPanel"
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

interface SubtaskRowProps {
  subtask: Subtask
  role: "SUPERADMIN" | "ADMIN"
  onUpdate: (subtask: Subtask) => void
  onDelete: (id: string) => void
}

export function SubtaskRow({ subtask, role, onUpdate, onDelete }: SubtaskRowProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)

  async function handleDelete() {
    const res = await fetch(`/api/tasks/${subtask.task_id}/subtasks/${subtask.id}`, {
      method: "DELETE",
    })
    if (res.ok) {
      toast({ title: "Subtask archived" })
      onDelete(subtask.id)
    } else {
      const data = await res.json()
      toast({ title: "Error", description: data.error, variant: "destructive" })
    }
  }

  async function handleStatusChange(status: string) {
    const res = await fetch(`/api/tasks/${subtask.task_id}/subtasks/${subtask.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
    const data = await res.json()
    if (res.ok) onUpdate(data.data)
  }

  return (
    <>
      <div className="flex items-start gap-3 pl-4 py-2.5 group hover:bg-rose-gold-blush/30 rounded-lg transition-colors">
        {/* Status select */}
        <select
          value={subtask.status}
          onChange={(e) => handleStatusChange(e.target.value)}
          className={cn(
            "text-xs rounded-full px-2 py-1 border cursor-pointer focus:outline-none focus:ring-1 focus:ring-rose-gold-primary shrink-0",
            subtask.status === "COMPLETED"
              ? "bg-green-50 border-green-200 text-green-700"
              : subtask.status === "IN_PROGRESS"
              ? "bg-amber-50 border-amber-200 text-amber-700"
              : subtask.status === "ON_HOLD"
              ? "bg-rose-gold-blush border-rose-gold-border text-muted-grey"
              : "bg-white border-rose-gold-border text-muted-grey"
          )}
        >
          <option value="NOT_STARTED">Not Started</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="ON_HOLD">On Hold</option>
        </select>

        <div className="flex-1 min-w-0">
          <p className={cn(
            "text-sm text-charcoal",
            subtask.status === "COMPLETED" && "line-through text-muted-grey"
          )}>
            {subtask.title}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            {subtask.due_date && (
              <span className={cn(
                "text-xs",
                isOverdue(subtask.due_date) && subtask.status !== "COMPLETED"
                  ? "text-red-600"
                  : "text-muted-grey"
              )}>
                {formatDate(subtask.due_date)}
              </span>
            )}
            {subtask.updater && (
              <span className="text-xs text-muted-grey hidden sm:inline">
                · by {subtask.updater.full_name}
              </span>
            )}
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setHistoryOpen(true)}>
              <History className="h-4 w-4" /> History
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setDeleteOpen(true)}
              className="text-red-600 focus:text-red-700 focus:bg-red-50"
            >
              <Trash2 className="h-4 w-4" /> Archive
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <SubtaskForm
        open={editOpen}
        onOpenChange={setEditOpen}
        taskId={subtask.task_id}
        subtask={subtask as any}
        onSuccess={(updated) => onUpdate(updated as Subtask)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Archive subtask?"
        description={`"${subtask.title}" will be archived and hidden from the task list.`}
        confirmLabel="Archive"
        variant="destructive"
        onConfirm={handleDelete}
      />

      <VersionHistoryPanel
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        entityType="SUBTASK"
        entityId={subtask.id}
        taskId={subtask.task_id}
        entityTitle={subtask.title}
        role={role}
        onRestored={() => {}}
      />
    </>
  )
}
