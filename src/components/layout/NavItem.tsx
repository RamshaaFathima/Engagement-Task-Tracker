"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface NavItemProps {
  href: string
  label: string
  icon: LucideIcon
  collapsed?: boolean
  onClick?: () => void
}

export function NavItem({ href, label, icon: Icon, collapsed, onClick }: NavItemProps) {
  const pathname = usePathname()
  const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href))

  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px]",
        isActive
          ? "bg-rose-gold-blush text-rose-gold-primary"
          : "text-muted-grey hover:bg-rose-gold-blush/50 hover:text-charcoal",
        collapsed && "justify-center px-2"
      )}
      title={collapsed ? label : undefined}
    >
      <Icon
        className={cn(
          "h-5 w-5 shrink-0",
          isActive ? "text-rose-gold-primary" : "text-current"
        )}
      />
      {!collapsed && <span>{label}</span>}
    </Link>
  )
}
