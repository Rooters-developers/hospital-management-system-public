import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHmsAuth } from "@/hooks/useHmsAuth";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { CheckCircle, Shield, UserCheck, UserX, XCircle } from "lucide-react";
import { toast } from "sonner";

export default function UsersPage() {
  const { user } = useHmsAuth();
  const { data: users, refetch } = trpc.admin.getUsers.useQuery();
  const utils = trpc.useUtils();

  const approveMutation = trpc.admin.approveUser.useMutation({
    onSuccess: () => { toast.success("User status updated"); refetch(); },
    onError: (e) => toast.error(e.message),
  });

  const roleMutation = trpc.admin.updateUserRole.useMutation({
    onSuccess: () => { toast.success("Role updated"); refetch(); },
    onError: (e) => toast.error(e.message),
  });

  const toggleActiveMutation = trpc.admin.toggleUserActive.useMutation({
    onSuccess: () => { toast.success("User status changed"); refetch(); },
    onError: (e) => toast.error(e.message),
  });

  if (user?.role !== "admin") {
    return <div className="text-muted-foreground p-4 md:p-8">Access restricted to Administrators.</div>;
  }

  const pendingApprovals = users?.filter(u => !u.isApproved && u.role !== "admin") ?? [];
  const activeUsers = users?.filter(u => u.isApproved && u.isActive) ?? [];
  const inactiveUsers = users?.filter(u => !u.isActive) ?? [];

  return (
    <div className="space-y-4 md:space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">User Management</h1>
        <p className="text-sm text-muted-foreground mt-1">{users?.length ?? 0} registered staff members</p>
      </div>

      {/* Pending approvals */}
      {pendingApprovals.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            Pending Approvals ({pendingApprovals.length})
          </h2>
          <div className="space-y-2">
            {pendingApprovals.map(u => (
              <UserRow
                key={u.id}
                user={u}
                currentUserId={user.id}
                onApprove={(approved) => approveMutation.mutate({ id: u.id, approved })}
                onRoleChange={(role) => roleMutation.mutate({ id: u.id, role })}
                onToggleActive={(active) => toggleActiveMutation.mutate({ id: u.id, isActive: active })}
              />
            ))}
          </div>
        </div>
      )}

      {/* Active users */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3">Active Staff ({activeUsers.length})</h2>
        <div className="space-y-2">
          {activeUsers.map(u => (
            <UserRow
              key={u.id}
              user={u}
              currentUserId={user.id}
              onApprove={(approved) => approveMutation.mutate({ id: u.id, approved })}
              onRoleChange={(role) => roleMutation.mutate({ id: u.id, role })}
              onToggleActive={(active) => toggleActiveMutation.mutate({ id: u.id, isActive: active })}
            />
          ))}
        </div>
      </div>

      {/* Inactive users */}
      {inactiveUsers.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3">Inactive ({inactiveUsers.length})</h2>
          <div className="space-y-2">
            {inactiveUsers.map(u => (
              <UserRow
                key={u.id}
                user={u}
                currentUserId={user.id}
                onApprove={(approved) => approveMutation.mutate({ id: u.id, approved })}
                onRoleChange={(role) => roleMutation.mutate({ id: u.id, role })}
                onToggleActive={(active) => toggleActiveMutation.mutate({ id: u.id, isActive: active })}
              />
            ))}
          </div>
        </div>
      )}

      {(users?.length ?? 0) === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Shield className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No users registered yet</p>
        </div>
      )}
    </div>
  );
}

function UserRow({ user, currentUserId, onApprove, onRoleChange, onToggleActive }: {
  user: any;
  currentUserId: number;
  onApprove: (approved: boolean) => void;
  onRoleChange: (role: any) => void;
  onToggleActive: (active: boolean) => void;
}) {
  const isSelf = user.id === currentUserId;

  return (
    <div className={cn(
      "flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 rounded-xl border bg-card transition-colors gap-3 sm:gap-0",
      !user.isApproved && "border-amber-200 bg-amber-50/50 dark:bg-amber-900/10",
      !user.isActive && "opacity-60"
    )}>
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-10 w-10 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center shrink-0">
          {user.name?.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            {isSelf && <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">You</span>}
            {!user.isApproved && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">Pending</span>}
            {!user.isActive && <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">Inactive</span>}
          </div>
          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          {user.specialization && <p className="text-xs text-muted-foreground">{user.specialization}</p>}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
        {/* Role selector */}
        {!isSelf && (
          <Select value={user.role} onValueChange={onRoleChange}>
            <SelectTrigger className="h-8 text-xs sm:w-32 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="doctor">Doctor</SelectItem>
              <SelectItem value="receptionist">Receptionist</SelectItem>
              <SelectItem value="pharmacist">Pharmacist</SelectItem>
            </SelectContent>
          </Select>
        )}

        {/* Approve/reject for pending */}
        {!user.isApproved && !isSelf && (
          <div className="flex gap-2 w-full sm:w-auto">
            <Button size="sm" onClick={() => onApprove(true)} className="gap-1.5 h-8 flex-1 sm:flex-none text-xs">
              <CheckCircle className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Approve</span>
            </Button>
            <Button size="sm" variant="destructive" onClick={() => onApprove(false)} className="h-8 flex-1 sm:flex-none">
              <XCircle className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {/* Toggle active */}
        {user.isApproved && !isSelf && (
          <Button
            size="sm"
            variant={user.isActive ? "outline" : "default"}
            onClick={() => onToggleActive(!user.isActive)}
            className="h-8 gap-1.5 w-full sm:w-auto text-xs"
          >
            {user.isActive ? <><UserX className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Deactivate</span></> : <><UserCheck className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Activate</span></>}
          </Button>
        )}
      </div>
    </div>
  );
}
