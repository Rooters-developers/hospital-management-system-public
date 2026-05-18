import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useHmsAuth } from "@/hooks/useHmsAuth";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { Activity, Clock, Stethoscope, Users } from "lucide-react";
import { useLocation } from "wouter";

export default function QueuePage() {
  const { user } = useHmsAuth();
  const [, setLocation] = useLocation();

  const queryInput = user?.role === "doctor" ? { doctorId: user.id } : {};
  const { data: tokens, refetch } = trpc.patients.getQueue.useQuery(queryInput, {
    refetchInterval: 10_000,
  });
  const { data: doctors } = trpc.patients.getDoctors.useQuery();

  const updateStatus = trpc.patients.updateTokenStatus.useMutation({
    onSuccess: () => refetch(),
  });

  const waiting = tokens?.filter(t => t.status === "waiting") ?? [];
  const inProgress = tokens?.filter(t => t.status === "in_progress") ?? [];
  const completed = tokens?.filter(t => t.status === "completed") ?? [];

  const getDoctorName = (id: number) => doctors?.find(d => d.id === id)?.name ?? "Unknown";

  return (
    <div className="space-y-4 md:space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Patient Queue</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {user?.role === "doctor" ? "Your assigned patients today" : "All patients today — live view"}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
        {[
          { label: "Waiting", count: waiting.length, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-50 dark:bg-yellow-900/20" },
          { label: "In Progress", count: inProgress.length, icon: Activity, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20" },
          { label: "Completed", count: completed.length, icon: Stethoscope, color: "text-green-600", bg: "bg-green-50 dark:bg-green-900/20" },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground font-medium">{s.label}</p>
                <p className="text-xl sm:text-2xl font-bold mt-1">{s.count}</p>
              </div>
              <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center shrink-0", s.bg)}>
                <s.icon className={cn("h-4 w-4", s.color)} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Queue sections */}
      {waiting.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-yellow-500 animate-pulse" />
              Waiting ({waiting.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {waiting.map(t => (
              <QueueRow
                key={t.id}
                token={t}
                doctorName={getDoctorName(t.doctorId)}
                onConsult={user?.role === "doctor" ? () => setLocation(`/consultation/${t.id}`) : undefined}
                onUpdateStatus={user?.role === "doctor" ? (status) => updateStatus.mutate({ id: t.id, status }) : undefined}
              />
            ))}
          </CardContent>
        </Card>
      )}

      {inProgress.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
              In Progress ({inProgress.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {inProgress.map(t => (
              <QueueRow
                key={t.id}
                token={t}
                doctorName={getDoctorName(t.doctorId)}
                onConsult={user?.role === "doctor" ? () => setLocation(`/consultation/${t.id}`) : undefined}
              />
            ))}
          </CardContent>
        </Card>
      )}

      {completed.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-muted-foreground">
              Completed ({completed.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {completed.map(t => (
              <QueueRow key={t.id} token={t} doctorName={getDoctorName(t.doctorId)} />
            ))}
          </CardContent>
        </Card>
      )}

      {(tokens?.length ?? 0) === 0 && (
        <div className="text-center py-16">
          <Users className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground">No patients in queue today</p>
        </div>
      )}
    </div>
  );
}

function QueueRow({ token, doctorName, onConsult, onUpdateStatus }: {
  token: any;
  doctorName: string;
  onConsult?: () => void;
  onUpdateStatus?: (status: any) => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-3.5 rounded-xl border bg-card hover:bg-accent/30 transition-colors gap-3 sm:gap-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-10 w-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm shrink-0">
          {String(token.tokenNumber).padStart(2, "0")}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <span className="font-semibold text-sm truncate">{token.patientName ?? `Token #${String(token.tokenNumber).padStart(2, "0")}`}</span>
            {token.patientAge && <span className="text-xs text-muted-foreground whitespace-nowrap">{token.patientAge}y</span>}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap", `status-${token.status}`)}>
              {token.status.replace("_", " ")}
            </span>
            <span className="text-xs text-muted-foreground capitalize truncate">{token.visitType?.replace("_"," ")} — {token.consultationType}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">Dr. {doctorName}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 w-full sm:w-auto">
        {onConsult && token.status !== "completed" && (
          <Button size="sm" onClick={onConsult} className="gap-1.5 flex-1 sm:flex-none text-xs">
            <Stethoscope className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Consult</span>
          </Button>
        )}
        {onUpdateStatus && token.status === "waiting" && (
          <Button size="sm" variant="outline" onClick={() => onUpdateStatus("in_progress")} className="flex-1 sm:flex-none text-xs">
            Start
          </Button>
        )}
      </div>
    </div>
  );
}
