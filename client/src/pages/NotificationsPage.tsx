import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { AlertTriangle, Bell, CheckCheck, ClipboardList, Package, User } from "lucide-react";
import { toast } from "sonner";

const ICONS: Record<string, React.ElementType> = {
  new_token: User,
  prescription_ready: ClipboardList,
  low_stock: AlertTriangle,
  user_registered: User,
  default: Bell,
};

export default function NotificationsPage() {
  const { data: notifications, refetch } = trpc.notifications.list.useQuery(undefined, { refetchInterval: 15_000 });
  const utils = trpc.useUtils();

  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => { refetch(); utils.notifications.unreadCount.invalidate(); },
  });

  const markAllRead = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => { toast.success("All notifications marked as read"); refetch(); utils.notifications.unreadCount.invalidate(); },
  });

  const unread = notifications?.filter(n => !n.isRead) ?? [];

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">{unread.length} unread</p>
        </div>
        {unread.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllRead.mutate()} className="gap-1.5">
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </Button>
        )}
      </div>

      {!notifications?.length ? (
        <div className="text-center py-16">
          <Bell className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => {
            const Icon = ICONS[n.type] ?? ICONS.default;
            return (
              <div
                key={n.id}
                onClick={() => !n.isRead && markRead.mutate({ id: n.id })}
                className={cn(
                  "flex items-start gap-3 p-4 rounded-xl border transition-all",
                  n.isRead
                    ? "bg-card opacity-60"
                    : "bg-primary/5 border-primary/20 cursor-pointer hover:bg-primary/10"
                )}
              >
                <div className={cn(
                  "h-9 w-9 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                  n.type === "low_stock" ? "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" :
                  n.type === "prescription_ready" ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" :
                  n.type === "new_token" ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" :
                  "bg-muted text-muted-foreground"
                )}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={cn("text-sm font-semibold", !n.isRead && "text-foreground")}>{n.title}</p>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5 whitespace-pre-line">{n.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(n.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                </div>
                {!n.isRead && <div className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
