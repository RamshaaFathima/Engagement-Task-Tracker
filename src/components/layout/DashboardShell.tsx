"use client"

import { ReactNode } from "react"
import { Sidebar } from "./Sidebar"
import { BottomNav } from "./BottomNav"
import { TopBar } from "./TopBar"

interface DashboardShellProps {
  children: ReactNode
  user: {
    id: string
    full_name: string
    username: string
    role: "SUPERADMIN" | "ADMIN"
    must_change_password: boolean
    session_version: number
  }
}

export function DashboardShell({ children, user }: DashboardShellProps) {
  return (
    <div className="flex h-[100dvh] overflow-hidden bg-rose-gold-ivory">
      {/* Desktop sidebar */}
      <Sidebar role={user.role} fullName={user.full_name} />

      {/* Main content area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar
          fullName={user.full_name}
          username={user.username}
          role={user.role}
        />

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6 pb-20 lg:pb-6">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <BottomNav role={user.role} />
    </div>
  )
}
