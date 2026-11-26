import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type TaskStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "ON_HOLD"

const STATUS_CONFIG: Record<TaskStatus, { label: string; variant: "outline" | "secondary" | "success" | "warning" | "default" | "destructive" }> = {
  NOT_STARTED: { label: "Not Started", variant: "outline" },
  IN_PROGRESS: { label: "In Progress", variant: "warning" },
  COMPLETED: { label: "Completed", variant: "success" },
  ON_HOLD: { label: "On Hold", variant: "secondary" },
}

interface StatusBadgeProps {
  status: TaskStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? { label: status, variant: "outline" as const }
  return (
    <Badge variant={config.variant} className={cn("text-xs whitespace-nowrap", className)}>
      {config.label}
    </Badge>
  )
}
