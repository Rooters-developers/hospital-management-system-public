import { useHmsAuth } from "@/hooks/useHmsAuth";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Activity,
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

type NavItem = {
  icon: React.ElementType;
  label: string;
  path: string;
  roles: string[];
};

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/", roles: ["admin", "doctor", "receptionist", "pharmacist"] },
  { icon: Users, label: "Patients", path: "/patients", roles: ["receptionist", "admin"] },
  { icon: ClipboardList, label: "Queue", path: "/queue", roles: ["doctor", "receptionist", "admin"] },
  { icon: Stethoscope, label: "Consultations", path: "/queue", roles: ["doctor"] },
  { icon: FlaskConical, label: "Pharmacy", path: "/pharmacy", roles: ["pharmacist", "admin"] },
  { icon: Package, label: "Medicines", path: "/medicines", roles: ["admin", "pharmacist"] },
  { icon: Users, label: "Users", path: "/users", roles: ["admin"] },
];

// Deduplicate nav items per role
function getNavItems(role: string) {
  const seen = new Set<string>();
  return navItems.filter(item => {
    if (!item.roles.includes(role)) return false;
    if (seen.has(item.path)) return false;
    seen.add(item.path);
    return true;
  });
}

export default function ClinicLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useHmsAuth();
  const [location, setLocation] = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      setLocation("/login");
    }
  }, [loading, user, setLocation]);

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <div className="w-64 bg-sidebar border-r border-sidebar-border p-4 space-y-3">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 rounded-lg opacity-20" />)}
        </div>
        <div className="flex-1 p-8 space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const items = getNavItems(user.role);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-300 ease-in-out z-50",
        "fixed lg:relative h-full",
        collapsed ? "w-16" : "w-64",
        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 h-16 px-4 border-b border-sidebar-border shrink-0">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <Activity className="h-4 w-4 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate text-sidebar-foreground">MediCare Clinic</p>
              <p className="text-xs text-sidebar-foreground/50 truncate capitalize">{user.role}</p>
            </div>
          )}
          <button
            className="ml-auto h-7 w-7 rounded-md hover:bg-sidebar-accent flex items-center justify-center transition-colors lg:flex hidden"
            onClick={() => setCollapsed(c => !c)}
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
          </button>
          <button className="ml-auto lg:hidden" onClick={() => setMobileOpen(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {items.map(item => {
            const isActive = location === item.path || (item.path !== "/" && location.startsWith(item.path));
            return (
              <Tooltip key={item.path + item.label} delayDuration={0}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => { setLocation(item.path); setMobileOpen(false); }}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <item.icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary-foreground" : "")} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                </TooltipTrigger>
                {collapsed && <TooltipContent side="right">{item.label}</TooltipContent>}
              </Tooltip>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-sidebar-border space-y-1 shrink-0">
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <button
                onClick={() => { setLocation("/notifications"); setMobileOpen(false); }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                  location === "/notifications"
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <Bell className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Notifications</span>}
              </button>
            </TooltipTrigger>
            {collapsed && <TooltipContent side="right">Notifications</TooltipContent>}
          </Tooltip>

          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <button
                onClick={logout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/70 hover:bg-red-500/10 hover:text-red-400 transition-all"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Sign Out</span>}
              </button>
            </TooltipTrigger>
            {collapsed && <TooltipContent side="right">Sign Out</TooltipContent>}
          </Tooltip>

          {!collapsed && (
            <div className="flex items-center gap-2 px-2 py-2 mt-1">
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarFallback className="text-xs bg-primary/20 text-primary font-semibold">
                  {user.name?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-xs font-medium truncate text-sidebar-foreground">{user.name}</p>
                <p className="text-xs text-sidebar-foreground/40 truncate">{user.email}</p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-14 border-b bg-card/80 backdrop-blur-sm flex items-center gap-3 px-4 shrink-0 sticky top-0 z-30">
          <button
            className="lg:hidden h-8 w-8 rounded-md hover:bg-accent flex items-center justify-center"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="flex-1" />
          <NotificationBell userId={user.id} onNavigate={() => setLocation("/notifications")} />
          <div className="flex items-center gap-2">
            <Avatar className="h-7 w-7">
              <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                {user.name?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block">
              <p className="text-sm font-medium leading-none">{user.name}</p>
              <p className="text-xs text-muted-foreground capitalize mt-0.5">{user.role}</p>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function NotificationBell({ userId, onNavigate }: { userId: number; onNavigate: () => void }) {
  const { data } = trpc.notifications.unreadCount.useQuery(undefined, {
    refetchInterval: 15_000, // poll every 15s for real-time feel
  });
  const count = data?.count ?? 0;

  return (
    <button
      onClick={onNavigate}
      className="relative h-8 w-8 rounded-md hover:bg-accent flex items-center justify-center transition-colors"
    >
      <Bell className="h-4 w-4" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </button>
  );
}
