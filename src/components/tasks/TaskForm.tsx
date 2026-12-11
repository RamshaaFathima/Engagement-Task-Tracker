"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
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
import { Loader2, Bell, Clock } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface Heading {
  id: string
  title: string
}

interface AssignableUser {
  id: string
  full_name: string
  username: string
  role: string
}

interface Task {
  id: string
  title: string
  description?: string | null
  status: string
  priority: string
  due_date?: string | null
  heading_id: string
  assigned_to?: string | null
  scheduled_time?: string | null
  reminder_minutes?: number | null
}

interface TaskFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  headings: Heading[]
  defaultHeadingId?: string
  task?: Task
  currentUserId?: string
  onSuccess: (task: Task) => void
}

function parseScheduleFromTask(task?: Task) {
  if (!task?.scheduled_time) {
    return {
      schedule_enabled: false,
      scheduled_date: "",
      scheduled_time_of_day: "",
      reminder_number: "",
      reminder_unit: "minutes" as const,
    }
  }
  const dt = new Date(task.scheduled_time)
  const scheduled_date = dt.toISOString().slice(0, 10)
  const scheduled_time_of_day = dt.toISOString().slice(11, 16)

  let reminder_number = ""
  let reminder_unit: "minutes" | "hours" | "days" = "minutes"
  if (task.reminder_minutes) {
    if (task.reminder_minutes % 1440 === 0) {
      reminder_number = String(task.reminder_minutes / 1440)
      reminder_unit = "days"
    } else if (task.reminder_minutes % 60 === 0) {
      reminder_number = String(task.reminder_minutes / 60)
      reminder_unit = "hours"
    } else {
      reminder_number = String(task.reminder_minutes)
      reminder_unit = "minutes"
    }
  }

  return { schedule_enabled: true, scheduled_date, scheduled_time_of_day, reminder_number, reminder_unit }
}

export function TaskForm({
  open,
  onOpenChange,
  headings,
  defaultHeadingId,
  task,
  currentUserId,
  onSuccess,
}: TaskFormProps) {
  const isEdit = !!task
  const [loading, setLoading] = useState(false)
  const [users, setUsers] = useState<AssignableUser[]>([])

  const [form, setForm] = useState(() => ({
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "NOT_STARTED",
    priority: task?.priority ?? "MEDIUM",
    due_date: task?.due_date ? task.due_date.split("T")[0] : "",
    heading_id: task?.heading_id ?? defaultHeadingId ?? headings[0]?.id ?? "",
    assigned_to: task?.assigned_to ?? "",
    ...parseScheduleFromTask(task),
  }))

  useEffect(() => {
    if (!open) return
    fetch("/api/users/assignable")
      .then((r) => r.json())
      .then((d) => { if (d.data) setUsers(d.data) })
      .catch(() => {})
  }, [open])

  useEffect(() => {
    if (open) {
      setForm({
        title: task?.title ?? "",
        description: task?.description ?? "",
        status: task?.status ?? "NOT_STARTED",
        priority: task?.priority ?? "MEDIUM",
        due_date: task?.due_date ? task.due_date.split("T")[0] : "",
        heading_id: task?.heading_id ?? defaultHeadingId ?? headings[0]?.id ?? "",
        assigned_to: task?.assigned_to ?? "",
        ...parseScheduleFromTask(task),
      })
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) return
    setLoading(true)

    try {
      const url = isEdit ? `/api/tasks/${task.id}` : "/api/tasks"
      const method = isEdit ? "PATCH" : "POST"

      const scheduledTimeISO =
        form.schedule_enabled && form.scheduled_date && form.scheduled_time_of_day
          ? new Date(`${form.scheduled_date}T${form.scheduled_time_of_day}:00`).toISOString()
          : null

      const unitMultiplier: Record<string, number> = { minutes: 1, hours: 60, days: 1440 }
      const reminder_minutes =
        form.schedule_enabled && form.reminder_number
          ? Number(form.reminder_number) * unitMultiplier[form.reminder_unit]
          : null

      const body = {
        title: form.title,
        description: form.description || null,
        status: form.status,
        priority: form.priority,
        due_date: form.due_date || null,
        heading_id: form.heading_id,
        assigned_to: form.assigned_to || null,
        scheduled_time: scheduledTimeISO,
        reminder_minutes,
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        toast({
          title: "Error",
          description: data.error ?? "Failed to save task",
          variant: "destructive",
        })
        return
      }

      toast({ title: isEdit ? "Task updated" : "Task created" })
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
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit task" : "Create task"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEdit && (
            <div className="space-y-1.5">
              <Label>Heading</Label>
              <Select
                value={form.heading_id}
                onValueChange={(v) => setForm((p) => ({ ...p, heading_id: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select heading" />
                </SelectTrigger>
                <SelectContent>
                  {headings.map((h) => (
                    <SelectItem key={h.id} value={h.id}>
                      {h.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title *</Label>
            <Input
              id="task-title"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Task title"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Description</Label>
            <Textarea
              id="task-desc"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional description"
              rows={3}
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
              <Label>Priority</Label>
              <Select
                value={form.priority}
                onValueChange={(v) => setForm((p) => ({ ...p, priority: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                  <SelectItem value="URGENT">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Assignee */}
          {users.length > 0 && (
            <div className="space-y-1.5">
              <Label>Assign to</Label>
              <Select
                value={form.assigned_to || "__none__"}
                onValueChange={(v) =>
                  setForm((p) => ({ ...p, assigned_to: v === "__none__" ? "" : v }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Unassigned" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Unassigned</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.full_name}
                      {u.id === currentUserId ? " (You)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="task-due">Due date</Label>
            <Input
              id="task-due"
              type="date"
              value={form.due_date}
              onChange={(e) => setForm((p) => ({ ...p, due_date: e.target.value }))}
            />
          </div>

          {/* Schedule toggle section */}
          <div className="rounded-lg border border-rose-gold-border bg-rose-gold-blush/30 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2 cursor-pointer" htmlFor="schedule-toggle">
                <Clock className="h-4 w-4 text-rose-gold-primary" />
                Schedule
              </Label>
              <Switch
                id="schedule-toggle"
                checked={form.schedule_enabled}
                onCheckedChange={(v) =>
                  setForm((p) => ({
                    ...p,
                    schedule_enabled: v,
                    scheduled_date: v ? p.scheduled_date : "",
                    scheduled_time_of_day: v ? p.scheduled_time_of_day : "",
                    reminder_number: v ? p.reminder_number : "",
                  }))
                }
              />
            </div>

            {form.schedule_enabled && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="sched-date" className="text-xs text-muted-grey">Date</Label>
                    <Input
                      id="sched-date"
                      type="date"
                      value={form.scheduled_date}
                      onChange={(e) => setForm((p) => ({ ...p, scheduled_date: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sched-time" className="text-xs text-muted-grey">Time</Label>
                    <Input
                      id="sched-time"
                      type="time"
                      value={form.scheduled_time_of_day}
                      onChange={(e) => setForm((p) => ({ ...p, scheduled_time_of_day: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5 text-xs text-muted-grey">
                    <Bell className="h-3.5 w-3.5" />
                    Remind me before
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="1"
                      value={form.reminder_number}
                      onChange={(e) => setForm((p) => ({ ...p, reminder_number: e.target.value }))}
                      placeholder="30"
                      className="w-20"
                    />
                    <Select
                      value={form.reminder_unit}
                      onValueChange={(v) => setForm((p) => ({ ...p, reminder_unit: v as "minutes" | "hours" | "days" }))}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="minutes">minutes</SelectItem>
                        <SelectItem value="hours">hours</SelectItem>
                        <SelectItem value="days">days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-xs text-muted-grey">Requires a verified phone number.</p>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 mt-2">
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
                "Create task"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
