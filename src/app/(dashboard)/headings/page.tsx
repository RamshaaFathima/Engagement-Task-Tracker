"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { PageHeader } from "@/components/shared/PageHeader"
import { EmptyState } from "@/components/shared/EmptyState"
import { CardSkeleton } from "@/components/shared/LoadingSkeleton"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { toast } from "@/hooks/use-toast"
import {
  Plus,
  MoreHorizontal,
  Pencil,
  Archive,
  ArchiveRestore,
  Trash2,
  Loader2,
  Layers,
  Calendar,
  Search,
} from "lucide-react"

interface Heading {
  id: string
  title: string
  description: string | null
  display_order: number
  is_archived: boolean
  created_at: string
  _count: { tasks: number }
}

interface HeadingFormState {
  title: string
  description: string
}

type DialogMode = "create" | "edit"

export default function HeadingsPage() {
  const [headings, setHeadings] = useState<Heading[]>([])
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<string>("ADMIN")
  const [tab, setTab] = useState<"active" | "archived">("active")
  const [search, setSearch] = useState("")

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<DialogMode>("create")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<HeadingFormState>({ title: "", description: "" })
  const [formLoading, setFormLoading] = useState(false)
  const [formError, setFormError] = useState("")

  // Confirm dialog state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{
    type: "archive" | "unarchive" | "delete"
    heading: Heading
  } | null>(null)

  // Load user role + headings
  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const [meRes, activeRes, archivedRes] = await Promise.all([
        fetch("/api/me"),
        fetch("/api/headings"),
        fetch("/api/headings?archived=true"),
      ])
      const meData = await meRes.json()
      const activeData = await activeRes.json()
      const archivedData = await archivedRes.json()

      if (meData.role) setRole(meData.role)

      const active: Heading[] = activeRes.ok ? activeData.data ?? [] : []
      const archived: Heading[] = archivedRes.ok
        ? (archivedData.data ?? []).filter((h: Heading) => h.is_archived)
        : []

      setHeadings([...active, ...archived])
    } catch {
      toast({ title: "Error", description: "Failed to load headings", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  // Guard: not SUPERADMIN
  if (!loading && role !== "SUPERADMIN") {
    return (
      <EmptyState
        icon={Layers}
        title="Access restricted"
        description="Heading management is only available to Superadmins."
      />
    )
  }

  // Split by archived status, then apply search filter
  const activeHeadings = useMemo(() => {
    const q = search.trim().toLowerCase()
    return headings.filter(
      (h) =>
        !h.is_archived &&
        (!q ||
          h.title.toLowerCase().includes(q) ||
          (h.description ?? "").toLowerCase().includes(q))
    )
  }, [headings, search])

  const archivedHeadings = useMemo(() => {
    const q = search.trim().toLowerCase()
    return headings.filter(
      (h) =>
        h.is_archived &&
        (!q ||
          h.title.toLowerCase().includes(q) ||
          (h.description ?? "").toLowerCase().includes(q))
    )
  }, [headings, search])

  // Open create dialog
  function openCreate() {
    setDialogMode("create")
    setEditingId(null)
    setForm({ title: "", description: "" })
    setFormError("")
    setDialogOpen(true)
  }

  // Open edit dialog
  function openEdit(heading: Heading) {
    setDialogMode("edit")
    setEditingId(heading.id)
    setForm({ title: heading.title, description: heading.description ?? "" })
    setFormError("")
    setDialogOpen(true)
  }

  // Submit create/edit
  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError("")

    if (!form.title.trim()) {
      setFormError("Title is required")
      return
    }

    setFormLoading(true)
    try {
      let res: Response
      if (dialogMode === "create") {
        res = await fetch("/api/headings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: form.title.trim(), description: form.description.trim() || null }),
        })
      } else {
        res = await fetch(`/api/headings/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: form.title.trim(), description: form.description.trim() || null }),
        })
      }

      const data = await res.json()

      if (!res.ok) {
        setFormError(data.error || "Something went wrong")
        return
      }

      toast({
        title: dialogMode === "create" ? "Heading created" : "Heading updated",
        description:
          dialogMode === "create"
            ? `"${form.title.trim()}" has been created.`
            : `"${form.title.trim()}" has been updated.`,
      })
      setDialogOpen(false)
      await fetchAll()
    } catch {
      setFormError("Network error. Please try again.")
    } finally {
      setFormLoading(false)
    }
  }

  // Archive / unarchive / delete confirm
  function triggerArchive(heading: Heading) {
    setConfirmAction({ type: "archive", heading })
    setConfirmOpen(true)
  }
  function triggerUnarchive(heading: Heading) {
    setConfirmAction({ type: "unarchive", heading })
    setConfirmOpen(true)
  }
  function triggerDelete(heading: Heading) {
    setConfirmAction({ type: "delete", heading })
    setConfirmOpen(true)
  }

  async function handleConfirm() {
    if (!confirmAction) return
    const { type, heading } = confirmAction

    if (type === "archive") {
      const res = await fetch(`/api/headings/${heading.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_archived: true }),
      })
      if (res.ok) {
        toast({ title: "Heading archived", description: `"${heading.title}" has been archived.` })
        await fetchAll()
      } else {
        const data = await res.json()
        toast({ title: "Error", description: data.error || "Failed to archive", variant: "destructive" })
      }
    } else if (type === "unarchive") {
      const res = await fetch(`/api/headings/${heading.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_archived: false }),
      })
      if (res.ok) {
        toast({ title: "Heading restored", description: `"${heading.title}" has been restored.` })
        await fetchAll()
      } else {
        const data = await res.json()
        toast({ title: "Error", description: data.error || "Failed to restore", variant: "destructive" })
      }
    } else if (type === "delete") {
      const res = await fetch(`/api/headings/${heading.id}`, { method: "DELETE" })
      if (res.ok) {
        toast({ title: "Heading deleted", description: `"${heading.title}" has been deleted.` })
        await fetchAll()
      } else {
        const data = await res.json()
        toast({ title: "Cannot delete", description: data.error || "Failed to delete", variant: "destructive" })
        // Re-throw so ConfirmDialog closes normally only on success
        throw new Error(data.error || "Failed to delete")
      }
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Headings"
        description="Organise tasks under headings (categories)"
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-1" />
            New Heading
          </Button>
        }
      />

      {!loading && headings.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-grey pointer-events-none" />
          <Input
            placeholder="Search headings…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setTab(v as "active" | "archived")}>
          <TabsList>
            <TabsTrigger value="active">
              Active
              {activeHeadings.length > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-rose-gold-primary/10 text-rose-gold-primary px-1.5 py-0.5 text-xs font-medium">
                  {activeHeadings.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="archived">
              Archived
              {archivedHeadings.length > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-muted-grey/10 text-muted-grey px-1.5 py-0.5 text-xs font-medium">
                  {archivedHeadings.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-3">
            {activeHeadings.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No active headings"
                description="Create a heading to start organising tasks under categories."
                action={
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="h-4 w-4 mr-1" />
                    New Heading
                  </Button>
                }
              />
            ) : (
              activeHeadings.map((heading) => (
                <HeadingRow
                  key={heading.id}
                  heading={heading}
                  onEdit={openEdit}
                  onArchive={triggerArchive}
                  onUnarchive={triggerUnarchive}
                  onDelete={triggerDelete}
                  formatDate={formatDate}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="archived" className="space-y-3">
            {archivedHeadings.length === 0 ? (
              <EmptyState
                icon={Archive}
                title="No archived headings"
                description="Archived headings will appear here."
              />
            ) : (
              archivedHeadings.map((heading) => (
                <HeadingRow
                  key={heading.id}
                  heading={heading}
                  onEdit={openEdit}
                  onArchive={triggerArchive}
                  onUnarchive={triggerUnarchive}
                  onDelete={triggerDelete}
                  formatDate={formatDate}
                />
              ))
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === "create" ? "New Heading" : "Edit Heading"}
            </DialogTitle>
            <DialogDescription>
              {dialogMode === "create"
                ? "Add a new category heading to organise tasks under."
                : "Update the heading title and description."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label htmlFor="heading-title">
                Title <span className="text-rose-gold-primary">*</span>
              </Label>
              <Input
                id="heading-title"
                placeholder="e.g. Venue & Decoration"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                disabled={formLoading}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="heading-description">Description</Label>
              <Textarea
                id="heading-description"
                placeholder="Optional description for this heading…"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                disabled={formLoading}
                rows={3}
                className="resize-none"
              />
            </div>

            {formError && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={formLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={formLoading}>
                {formLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                    Saving…
                  </>
                ) : dialogMode === "create" ? (
                  "Create Heading"
                ) : (
                  "Save Changes"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog */}
      {confirmAction && (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={
            confirmAction.type === "archive"
              ? "Archive heading?"
              : confirmAction.type === "unarchive"
              ? "Restore heading?"
              : "Delete heading?"
          }
          description={
            confirmAction.type === "archive"
              ? `Archive "${confirmAction.heading.title}"? It will no longer appear in the active list.`
              : confirmAction.type === "unarchive"
              ? `Restore "${confirmAction.heading.title}" to the active list?`
              : `Permanently delete "${confirmAction.heading.title}"? This cannot be undone. The heading must have no active tasks.`
          }
          confirmLabel={
            confirmAction.type === "archive"
              ? "Archive"
              : confirmAction.type === "unarchive"
              ? "Restore"
              : "Delete"
          }
          variant={confirmAction.type === "delete" ? "destructive" : "default"}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  )
}

// ─── Sub-component: individual heading row ───────────────────────────────────

interface HeadingRowProps {
  heading: Heading
  onEdit: (h: Heading) => void
  onArchive: (h: Heading) => void
  onUnarchive: (h: Heading) => void
  onDelete: (h: Heading) => void
  formatDate: (iso: string) => string
}

function HeadingRow({
  heading,
  onEdit,
  onArchive,
  onUnarchive,
  onDelete,
  formatDate,
}: HeadingRowProps) {
  return (
    <Card className="border-rose-gold-border bg-white hover:shadow-sm transition-shadow">
      <CardHeader className="pb-3 pt-4 px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-medium text-charcoal truncate">{heading.title}</h3>
              {heading.is_archived && (
                <Badge variant="secondary" className="text-xs shrink-0">
                  Archived
                </Badge>
              )}
            </div>
            {heading.description && (
              <p className="text-sm text-muted-grey mt-0.5 line-clamp-2">
                {heading.description}
              </p>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-grey">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Actions</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {!heading.is_archived && (
                <DropdownMenuItem onClick={() => onEdit(heading)}>
                  <Pencil className="h-4 w-4 mr-2" />
                  Edit
                </DropdownMenuItem>
              )}
              {heading.is_archived ? (
                <DropdownMenuItem onClick={() => onUnarchive(heading)}>
                  <ArchiveRestore className="h-4 w-4 mr-2" />
                  Restore
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => onArchive(heading)}>
                  <Archive className="h-4 w-4 mr-2" />
                  Archive
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600"
                onClick={() => onDelete(heading)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="px-5 pb-4 pt-0">
        <div className="flex items-center gap-4 text-sm text-muted-grey">
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5" />
            <span>
              {heading._count.tasks}{" "}
              {heading._count.tasks === 1 ? "task" : "tasks"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(heading.created_at)}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
