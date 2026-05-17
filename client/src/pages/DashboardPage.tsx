import { useHmsAuth } from "@/hooks/useHmsAuth";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  DollarSign,
  Package,
  Stethoscope,
  TrendingUp,
  Users,
} from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const { user } = useHmsAuth();
  const [, setLocation] = useLocation();

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Good {getGreeting()}, {user.name.replace(/^Dr\.?\s*/i, "").split(" ")[0]}
        </h1>
        <p className="text-muted-foreground text-sm mt-1 capitalize">
          {user.role} Dashboard — {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>

      {/* Role-specific content */}
      {user.role === "admin" && <AdminDashboard onNavigate={setLocation} />}
      {user.role === "doctor" && <DoctorDashboard userId={user.id} onNavigate={setLocation} />}
      {user.role === "receptionist" && <ReceptionistDashboard onNavigate={setLocation} />}
      {user.role === "pharmacist" && <PharmacistDashboard onNavigate={setLocation} />}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────
function AdminDashboard({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { data: stats, isLoading } = trpc.admin.getDashboardStats.useQuery();
  const { data: lowStock } = trpc.medicines.getLowStock.useQuery();
  const { data: users } = trpc.admin.getUsers.useQuery();

  const pendingApprovals = users?.filter(u => !u.isApproved && u.role !== "admin").length ?? 0;

  const statCards = [
    { label: "Today's Patients", value: stats?.todayPatients ?? 0, icon: Users, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20" },
    { label: "Pending Consultations", value: stats?.pendingConsultations ?? 0, icon: Stethoscope, color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-900/20" },
    { label: "Low Stock Medicines", value: stats?.lowStockCount ?? 0, icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/20" },
    { label: "Today's Revenue", value: `PKR ${(stats?.todayRevenue ?? 0).toLocaleString()}`, icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <div key={i} className="stat-card">
            {isLoading ? <Skeleton className="h-16" /> : (
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">{card.label}</p>
                  <p className="text-2xl font-bold mt-1.5 text-foreground">{card.value}</p>
                </div>
                <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", card.bg)}>
                  <card.icon className={cn("h-5 w-5", card.color)} />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Approvals */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Pending Approvals</CardTitle>
              {pendingApprovals > 0 && <Badge variant="destructive">{pendingApprovals}</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            {pendingApprovals === 0 ? (
              <p className="text-sm text-muted-foreground">No pending approvals</p>
            ) : (
              <div className="space-y-2">
                {users?.filter(u => !u.isApproved && u.role !== "admin").slice(0, 5).map(u => (
                  <div key={u.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50">
                    <div>
                      <p className="text-sm font-medium">{u.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{u.role} — {u.email}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => onNavigate("/users")}>Review</Button>
                  </div>
                ))}
              </div>
            )}
            <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={() => onNavigate("/users")}>
              Manage Users <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </CardContent>
        </Card>

        {/* Low Stock */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Low Stock Alerts</CardTitle>
              {(lowStock?.length ?? 0) > 0 && <Badge variant="destructive">{lowStock?.length}</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            {!lowStock?.length ? (
              <p className="text-sm text-muted-foreground">All medicines adequately stocked</p>
            ) : (
              <div className="space-y-2">
                {lowStock.slice(0, 5).map(m => (
                  <div key={m.id} className="flex items-center justify-between p-2.5 rounded-lg bg-amber-50 dark:bg-amber-900/10">
                    <div>
                      <p className="text-sm font-medium">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{m.strength} — {m.dosageForm}</p>
                    </div>
                    <span className="text-sm font-bold text-amber-600">{m.stock} left</span>
                  </div>
                ))}
              </div>
            )}
            <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={() => onNavigate("/medicines")}>
              Manage Inventory <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── Doctor Dashboard ─────────────────────────────────────────────────────────
function DoctorDashboard({ userId, onNavigate }: { userId: number; onNavigate: (path: string) => void }) {
  const { data: queue } = trpc.patients.getQueue.useQuery({ doctorId: userId }, { refetchInterval: 15_000 });
  const waiting = queue?.filter(t => t.status === "waiting") ?? [];
  const inProgress = queue?.filter(t => t.status === "in_progress") ?? [];
  const completed = queue?.filter(t => t.status === "completed") ?? [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Waiting", value: waiting.length, color: "text-yellow-600", bg: "bg-yellow-50 dark:bg-yellow-900/20", icon: Clock },
          { label: "In Progress", value: inProgress.length, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20", icon: Activity },
          { label: "Completed Today", value: completed.length, color: "text-green-600", bg: "bg-green-50 dark:bg-green-900/20", icon: TrendingUp },
        ].map((card, i) => (
          <div key={i} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">{card.label}</p>
                <p className="text-2xl font-bold mt-1.5">{card.value}</p>
              </div>
              <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", card.bg)}>
                <card.icon className={cn("h-5 w-5", card.color)} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold">Today's Patient Queue</CardTitle>
            <Button size="sm" onClick={() => onNavigate("/queue")}>View All</Button>
          </div>
        </CardHeader>
        <CardContent>
          {waiting.length === 0 ? (
            <div className="text-center py-8">
              <Stethoscope className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No patients waiting</p>
            </div>
          ) : (
            <div className="space-y-2">
              {waiting.slice(0, 5).map(t => (
                <div key={t.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="h-8 w-8 rounded-full bg-primary/10 text-primary text-sm font-bold flex items-center justify-center">
                      {String(t.tokenNumber).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{t.patientName ?? `Token #${String(t.tokenNumber).padStart(2, "0")}`}</p>
                      <p className="text-xs text-muted-foreground capitalize">{t.visitType?.replace("_"," ")} visit — {t.consultationType}</p>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => onNavigate(`/consultation/${t.id}`)}>
                    Consult
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Receptionist Dashboard ───────────────────────────────────────────────────
function ReceptionistDashboard({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { data: todayTokens } = trpc.patients.getQueue.useQuery({}, { refetchInterval: 15_000 });
  const waiting = todayTokens?.filter(t => t.status === "waiting") ?? [];
  const completed = todayTokens?.filter(t => t.status === "completed") ?? [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Today", value: todayTokens?.length ?? 0, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20", icon: Users },
          { label: "Waiting", value: waiting.length, color: "text-yellow-600", bg: "bg-yellow-50 dark:bg-yellow-900/20", icon: Clock },
          { label: "Completed", value: completed.length, color: "text-green-600", bg: "bg-green-50 dark:bg-green-900/20", icon: TrendingUp },
        ].map((card, i) => (
          <div key={i} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">{card.label}</p>
                <p className="text-2xl font-bold mt-1.5">{card.value}</p>
              </div>
              <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", card.bg)}>
                <card.icon className={cn("h-5 w-5", card.color)} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start gap-2" onClick={() => onNavigate("/patients")}>
              <Users className="h-4 w-4" /> Register New Patient & Generate Token
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => onNavigate("/queue")}>
              <Clock className="h-4 w-4" /> View Patient Queue
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Live Queue</CardTitle>
          </CardHeader>
          <CardContent>
            {waiting.length === 0 ? (
              <p className="text-sm text-muted-foreground">No patients waiting</p>
            ) : (
              <div className="space-y-2">
                {waiting.slice(0, 5).map(t => (
                  <div key={t.id} className="flex items-center justify-between p-2.5 rounded-lg bg-yellow-50 dark:bg-yellow-900/10">
                    <span className="text-sm font-medium">{t.patientName ?? `Token #${String(t.tokenNumber).padStart(2, "0")}`}</span>
                    <span className="text-xs status-waiting px-2 py-0.5 rounded-full">Waiting</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── Pharmacist Dashboard ─────────────────────────────────────────────────────
function PharmacistDashboard({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { data: stats } = trpc.pharmacy.getSaleStats.useQuery();
  const { data: lowStock } = trpc.medicines.getLowStock.useQuery();
  const { data: completedTokens } = trpc.patients.getQueue.useQuery({ status: "completed" }, { refetchInterval: 15_000 });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Today's Revenue", value: `PKR ${(stats?.todayRevenue ?? 0).toLocaleString()}`, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/20", icon: DollarSign },
          { label: "Prescriptions Ready", value: completedTokens?.length ?? 0, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20", icon: Activity },
          { label: "Low Stock Items", value: lowStock?.length ?? 0, color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/20", icon: AlertTriangle },
        ].map((card, i) => (
          <div key={i} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">{card.label}</p>
                <p className="text-2xl font-bold mt-1.5">{card.value}</p>
              </div>
              <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", card.bg)}>
                <card.icon className={cn("h-5 w-5", card.color)} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start gap-2" onClick={() => onNavigate("/pharmacy")}>
              <Package className="h-4 w-4" /> Dispense Prescription
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => onNavigate("/medicines")}>
              <AlertTriangle className="h-4 w-4" /> Check Inventory
            </Button>
          </CardContent>
        </Card>

        {(lowStock?.length ?? 0) > 0 && (
          <Card className="border-amber-200 dark:border-amber-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" /> Low Stock Alert
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {lowStock?.slice(0, 5).map(m => (
                  <div key={m.id} className="flex items-center justify-between p-2.5 rounded-lg bg-amber-50 dark:bg-amber-900/10">
                    <p className="text-sm font-medium">{m.name}</p>
                    <span className="text-sm font-bold text-amber-600">{m.stock} left</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
