import { LucideIcon } from "lucide-react"
import { ReactNode } from "react"

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-rose-gold-blush flex items-center justify-center mb-4">
          <Icon className="h-6 w-6 text-rose-gold-primary" />
        </div>
      )}
      <h3 className="text-base font-medium text-charcoal mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-muted-grey max-w-sm mb-6">{description}</p>
      )}
      {action}
    </div>
  )
}
