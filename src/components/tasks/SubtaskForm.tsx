"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Loader2 } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface Subtask {
  id: string
  title: string
  description?: string | null
  status: string
  due_date?: string | null
  task_id: string
}

interface SubtaskFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  taskId: string
  subtask?: Subtask
  onSuccess: (subtask: Subtask) => void
}

export function SubtaskForm({
  open,
  onOpenChange,
  taskId,
  subtask,
  onSuccess,
}: SubtaskFormProps) {
  const isEdit = !!subtask
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    title: subtask?.title ?? "",
    description: subtask?.description ?? "",
    status: subtask?.status ?? "NOT_STARTED",
    due_date: subtask?.due_date ? subtask.due_date.split("T")[0] : "",
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) return
    setLoading(true)

    try {
      const url = isEdit
        ? `/api/tasks/${taskId}/subtasks/${subtask.id}`
        : `/api/tasks/${taskId}/subtasks`
      const method = isEdit ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          due_date: form.due_date || null,
          description: form.description || null,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast({
          title: "Error",
          description: data.error ?? "Failed to save subtask",
          variant: "destructive",
        })
        return
      }

      toast({ title: isEdit ? "Subtask updated" : "Subtask created" })
      onSuccess(data.data)
      onOpenChange(false)
    } catch {
      toast({ title: "Error", description: "Something went wrong", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit subtask" : "Add subtask"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="st-title">Title *</Label>
            <Input
              id="st-title"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Subtask title"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="st-desc">Description</Label>
            <Textarea
              id="st-desc"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional description"
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NOT_STARTED">Not Started</SelectItem>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="ON_HOLD">On Hold</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="st-due">Due date</Label>
              <Input
                id="st-due"
                type="date"
                value={form.due_date}
                onChange={(e) => setForm((p) => ({ ...p, due_date: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                "Save changes"
              ) : (
                "Add subtask"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
