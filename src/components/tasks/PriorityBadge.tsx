import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT"

const PRIORITY_CONFIG: Record<Priority, { label: string; className: string }> = {
  LOW: { label: "Low", className: "bg-slate-100 text-slate-600 border-slate-200" },
  MEDIUM: { label: "Medium", className: "bg-blue-50 text-blue-700 border-blue-100" },
  HIGH: { label: "High", className: "bg-orange-50 text-orange-700 border-orange-100" },
  URGENT: { label: "Urgent", className: "bg-red-50 text-red-700 border-red-100" },
}

interface PriorityBadgeProps {
  priority: Priority
  className?: string
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const config = PRIORITY_CONFIG[priority] ?? { label: priority, className: "" }
  return (
    <Badge
      variant="outline"
      className={cn("text-xs whitespace-nowrap border", config.className, className)}
    >
      {config.label}
    </Badge>
  )
}
