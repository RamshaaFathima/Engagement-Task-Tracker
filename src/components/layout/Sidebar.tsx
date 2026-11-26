"use client"

import { useState } from "react"
import Link from "next/link"
import {
  LayoutDashboard,
  CheckSquare,
  Bookmark,
  Users,
  Activity,
  Settings,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { NavItem } from "./NavItem"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

interface NavItemConfig {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles: string[]
}

const NAV_ITEMS: NavItemConfig[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["SUPERADMIN", "ADMIN"] },
  { href: "/tasks", label: "Task Management", icon: CheckSquare, roles: ["SUPERADMIN", "ADMIN"] },
  { href: "/headings", label: "Headings", icon: Bookmark, roles: ["SUPERADMIN"] },
  { href: "/users", label: "User Management", icon: Users, roles: ["SUPERADMIN"] },
  { href: "/activity", label: "Activity Logs", icon: Activity, roles: ["SUPERADMIN"] },
  { href: "/settings", label: "Settings", icon: Settings, roles: ["SUPERADMIN"] },
  { href: "/activity", label: "My Activity", icon: Activity, roles: ["ADMIN"] },
  { href: "/profile", label: "Profile", icon: User, roles: ["ADMIN"] },
]

interface SidebarProps {
  role: "SUPERADMIN" | "ADMIN"
  fullName: string
}

export function Sidebar({ role, fullName }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)

  const items = NAV_ITEMS.filter((item) => item.roles.includes(role))

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col h-full bg-white border-r border-rose-gold-border transition-all duration-200 shrink-0",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          "flex items-center gap-3 px-4 py-5 border-b border-rose-gold-border",
          collapsed && "justify-center px-2"
        )}
      >
        <div className="w-8 h-8 rounded-full bg-rose-gold-blush flex items-center justify-center shrink-0">
          <svg width="18" height="18" viewBox="0 0 32 32" fill="none">
            <path
              d="M16 4C16 4 8 8 8 16C8 20.418 11.582 24 16 24C20.418 24 24 20.418 24 16C24 8 16 4 16 4Z"
              fill="#B76E79"
              opacity="0.7"
            />
            <path
              d="M16 8C16 8 10 11 10 16C10 19.314 12.686 22 16 22C19.314 22 22 19.314 22 16C22 11 16 8 16 8Z"
              fill="#B76E79"
            />
            <circle cx="16" cy="16" r="3" fill="white" />
          </svg>
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-charcoal leading-tight truncate">
              Wedding Tracker
            </p>
            <p className="text-xs text-muted-grey truncate">{fullName}</p>
          </div>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
        {items.map((item) => (
          <NavItem
            key={item.href + item.label}
            href={item.href}
            label={item.label}
            icon={item.icon as React.ComponentType<{ className?: string }> & { displayName?: string } as any}
            collapsed={collapsed}
          />
        ))}
      </nav>

      <Separator />

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed((v) => !v)}
        className="flex items-center justify-center p-3 m-2 rounded-lg hover:bg-rose-gold-blush text-muted-grey hover:text-charcoal transition-colors min-h-[44px]"
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
        {!collapsed && (
          <span className="ml-2 text-sm">Collapse</span>
        )}
      </button>
    </aside>
  )
}
