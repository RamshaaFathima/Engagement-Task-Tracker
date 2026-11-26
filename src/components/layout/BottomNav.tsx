"use client"

import {
  LayoutDashboard,
  CheckSquare,
  Users,
  Activity,
  User,
  Bookmark,
} from "lucide-react"
import { NavItem } from "./NavItem"
import { cn } from "@/lib/utils"

interface NavItemConfig {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles: string[]
}

const NAV_ITEMS: NavItemConfig[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard, roles: ["SUPERADMIN", "ADMIN"] },
  { href: "/tasks", label: "Tasks", icon: CheckSquare, roles: ["SUPERADMIN", "ADMIN"] },
  { href: "/headings", label: "Headings", icon: Bookmark, roles: ["SUPERADMIN"] },
  { href: "/users", label: "Users", icon: Users, roles: ["SUPERADMIN"] },
  { href: "/activity", label: "Activity", icon: Activity, roles: ["SUPERADMIN"] },
  { href: "/activity", label: "Activity", icon: Activity, roles: ["ADMIN"] },
  { href: "/profile", label: "Profile", icon: User, roles: ["ADMIN"] },
]

interface BottomNavProps {
  role: "SUPERADMIN" | "ADMIN"
}

export function BottomNav({ role }: BottomNavProps) {
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role)).slice(0, 5)

  return (
    <nav
      className={cn(
        "lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-rose-gold-border flex items-center justify-around px-2",
        "pb-safe"
      )}
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      {items.map((item) => (
        <NavItem
          key={item.href + item.label}
          href={item.href}
          label={item.label}
          icon={item.icon as any}
          collapsed
        />
      ))}
    </nav>
  )
}
