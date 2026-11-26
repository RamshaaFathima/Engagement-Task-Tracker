import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface RoleBadgeProps {
  role: "SUPERADMIN" | "ADMIN"
  className?: string
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  return (
    <Badge
      variant={role === "SUPERADMIN" ? "default" : "secondary"}
      className={cn("text-xs", className)}
    >
      {role === "SUPERADMIN" ? "Superadmin" : "Admin"}
    </Badge>
  )
}
