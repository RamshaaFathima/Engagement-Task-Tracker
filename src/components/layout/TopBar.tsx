"use client"

import { useRouter } from "next/navigation"
import { LogOut, ChevronDown, Menu } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { RoleBadge } from "@/components/shared/RoleBadge"
import { getInitials } from "@/lib/utils"
import { toast } from "@/hooks/use-toast"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface TopBarProps {
  title?: string
  fullName: string
  username: string
  role: "SUPERADMIN" | "ADMIN"
}

export function TopBar({ title, fullName, username, role }: TopBarProps) {
  const router = useRouter()

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" })
      router.push("/login")
      router.refresh()
    } catch {
      toast({ title: "Error", description: "Failed to sign out", variant: "destructive" })
    }
  }

  return (
    <header className="h-14 border-b border-rose-gold-border bg-white flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-3">
        {title && (
          <h2 className="text-base font-semibold text-charcoal hidden sm:block">
            {title}
          </h2>
        )}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 rounded-lg hover:bg-rose-gold-blush px-2 py-1.5 transition-colors min-h-[44px]">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">
                {getInitials(fullName)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-charcoal leading-tight">
                {fullName}
              </p>
              <p className="text-xs text-muted-grey">@{username}</p>
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              <RoleBadge role={role} />
              <ChevronDown className="h-3 w-3 text-muted-grey" />
            </div>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>
            <p className="font-medium text-charcoal">{fullName}</p>
            <p className="text-xs text-muted-grey font-normal">@{username}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleLogout}
            className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
