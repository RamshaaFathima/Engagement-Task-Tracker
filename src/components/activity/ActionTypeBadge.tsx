import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface ActionTypeBadgeProps {
  actionType: string
  className?: string
}

function getActionTypeStyling(actionType: string): string {
  const upper = actionType.toUpperCase()

  if (upper.startsWith("LOGIN")) {
    return "bg-blue-100 text-blue-700 border-transparent"
  }

  if (upper.startsWith("TASK_") || upper.startsWith("SUBTASK_")) {
    return "bg-rose-gold-blush text-rose-gold-deep border-transparent"
  }

  if (upper.startsWith("HEADING_")) {
    return "bg-violet-100 text-violet-700 border-transparent"
  }

  if (upper.startsWith("USER_")) {
    return "bg-orange-100 text-orange-700 border-transparent"
  }

  if (upper.startsWith("PASSWORD_") || upper === "LOGOUT") {
    return "bg-slate-100 text-slate-600 border-transparent"
  }

  return "bg-slate-100 text-slate-600 border-transparent"
}

function formatActionLabel(actionType: string): string {
  return actionType
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function ActionTypeBadge({ actionType, className }: ActionTypeBadgeProps) {
  return (
    <Badge
      className={cn(
        "text-xs font-medium",
        getActionTypeStyling(actionType),
        className
      )}
    >
      {formatActionLabel(actionType)}
    </Badge>
  )
}
