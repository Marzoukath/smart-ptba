"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  LayoutDashboard,
  Settings,
  FileText,
  Table2,
  FolderOpen,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Bell,
  LogOut,
  User,
  Menu,
  X,
  DollarSign,
} from "lucide-react"

interface AppShellProps {
  children: React.ReactNode
  userRole?: "admin" | "dg" | "rse" | "dt"
}

const roleNavItems = {
  admin: [
    { href: "/admin", label: "Administration", icon: Settings },
    { href: "/repertoire-prix", label: "Répertoire des Prix", icon: DollarSign },
    { href: "/documents", label: "Documents", icon: FolderOpen },
  ],
  dg: [
    { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { href: "/note-cadrage", label: "Note de Cadrage", icon: FileText },
    { href: "/cadre-resultats", label: "Cadre de Résultats", icon: Table2 },
    { href: "/documents", label: "Documents", icon: FolderOpen },
    { href: "/statistiques", label: "Statistiques", icon: BarChart3 },
  ],
  rse: [
    { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { href: "/cadre-resultats", label: "Cadre de Résultats", icon: Table2 },
    { href: "/documents", label: "Documents", icon: FolderOpen },
  ],
  dt: [
    { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { href: "/elaboration-ptba", label: "Élaboration PTBA", icon: Table2 },
    { href: "/documents", label: "Documents", icon: FolderOpen },
  ],
}

const roleLabels = {
  admin: "Administrateur",
  dg: "Directeur Général",
  rse: "RSE",
  dt: "Directeur Technique",
}

export function AppShell({ children, userRole = "dg" }: AppShellProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  
  const navItems = roleNavItems[userRole]

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-card border-b border-border z-50 flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="text-navy"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gold rounded-lg flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-navy" fill="currentColor">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className="font-bold text-navy">SMART PTBA</span>
          </div>
        </div>
        <UserMenu role={userRole} />
      </header>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full bg-card border-r border-border z-50 transition-all duration-300 ease-in-out",
          collapsed ? "w-20" : "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-border">
          <div className={cn("flex items-center gap-3", collapsed && "justify-center w-full")}>
            <div className="w-10 h-10 bg-gold rounded-lg flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-6 h-6 text-navy" fill="currentColor">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            {!collapsed && (
              <span className="font-bold text-navy text-lg">SMART PTBA</span>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                  collapsed && "justify-center",
                  isActive
                    ? "bg-navy text-white"
                    : "text-muted-foreground hover:bg-secondary hover:text-navy"
                )}
              >
                <item.icon className={cn("w-5 h-5 shrink-0", isActive && "text-gold")} />
                {!collapsed && (
                  <span className="font-medium">{item.label}</span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Collapse Button */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex absolute bottom-4 left-1/2 -translate-x-1/2 w-8 h-8 items-center justify-center bg-secondary rounded-full text-muted-foreground hover:text-navy hover:bg-secondary/80 transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </aside>

      {/* Main Content */}
      <div
        className={cn(
          "min-h-screen transition-all duration-300 ease-in-out",
          collapsed ? "lg:ml-20" : "lg:ml-64"
        )}
      >
        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 bg-card border-b border-border items-center justify-between px-6">
          <div>
            <span className="text-sm text-muted-foreground">
              {roleLabels[userRole]}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5 text-muted-foreground" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-gold rounded-full" />
            </Button>
            <UserMenu role={userRole} />
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6 pt-20 lg:pt-6">
          {children}
        </main>
      </div>
    </div>
  )
}

function UserMenu({ role }: { role: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="flex items-center gap-3 h-10 px-2">
          <Avatar className="w-8 h-8">
            <AvatarFallback className="bg-navy text-white text-sm">
              {role === "admin" ? "AD" : role === "dg" ? "DG" : role === "rse" ? "RS" : "DT"}
            </AvatarFallback>
          </Avatar>
          <div className="hidden lg:block text-left">
            <p className="text-sm font-medium text-navy">Jean Dupont</p>
            <p className="text-xs text-muted-foreground">{roleLabels[role as keyof typeof roleLabels]}</p>
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem>
          <User className="w-4 h-4 mr-2" />
          Mon profil
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Settings className="w-4 h-4 mr-2" />
          Paramètres
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive">
          <LogOut className="w-4 h-4 mr-2" />
          Déconnexion
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
