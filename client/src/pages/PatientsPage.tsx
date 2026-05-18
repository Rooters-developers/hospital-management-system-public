import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHmsAuth } from "@/hooks/useHmsAuth";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { CheckCircle, Clock, Plus, Search, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function PatientsPage() {
  const { user } = useHmsAuth();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"waiting" | "completed">("waiting");
  const { data: tokens, refetch } = trpc.patients.getQueue.useQuery({}, { refetchInterval: 10_000 });
  const { data: doctors } = trpc.patients.getDoctors.useQuery();

  const waiting = tokens?.filter(t => t.status === "waiting" || t.status === "in_progress") ?? [];
  const completed = tokens?.filter(t => t.status === "completed") ?? [];

  if (user?.role !== "receptionist" && user?.role !== "admin") {
    return <div className="text-muted-foreground p-8">Access restricted to Receptionists.</div>;
  }

  return (
    <div className="space-y-4 md:space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Patient Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Register patients and manage today's queue</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto"><UserPlus className="h-4 w-4" /> New Token</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Register Patient & Generate Token</DialogTitle>
            </DialogHeader>
            <TokenForm doctors={doctors ?? []} onSuccess={() => { setOpen(false); refetch(); }} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-lg w-full sm:w-fit overflow-x-auto">
        {(["waiting", "completed"] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-3 sm:px-4 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all whitespace-nowrap",
              activeTab === tab ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab === "waiting" ? `Waiting (${waiting.length})` : `Completed (${completed.length})`}
          </button>
        ))}
      </div>

      {/* Token list */}
      <div className="space-y-3">
        {(activeTab === "waiting" ? waiting : completed).length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Clock className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No patients {activeTab === "waiting" ? "waiting" : "completed"} today</p>
          </div>
        ) : (
          (activeTab === "waiting" ? waiting : completed).map(token => (
            <TokenCard key={token.id} token={token} doctors={doctors ?? []} onRefetch={refetch} />
          ))
        )}
      </div>
    </div>
  );
}

function TokenCard({ token, doctors, onRefetch }: { token: any; doctors: any[]; onRefetch: () => void }) {
  const doctor = doctors.find(d => d.id === token.doctorId);
  const updateStatus = trpc.patients.updateTokenStatus.useMutation({
    onSuccess: () => { toast.success("Status updated"); onRefetch(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-card border rounded-xl hover:shadow-sm transition-shadow gap-3 sm:gap-0">
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <div className="h-10 sm:h-12 w-10 sm:w-12 rounded-full bg-primary/10 text-primary font-bold text-base sm:text-lg flex items-center justify-center shrink-0">
          {String(token.tokenNumber).padStart(2, "0")}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <span className="font-semibold text-sm truncate">{token.patientName ?? "Unknown Patient"}</span>
            {token.patientAge && <span className="text-xs text-muted-foreground whitespace-nowrap">{token.patientAge}y</span>}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap", `status-${token.status}`)}>
              {token.status.replace("_", " ")}
            </span>
            <span className="text-xs text-muted-foreground capitalize truncate">{token.visitType?.replace("_", " ")} visit</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 truncate">
            Dr. {doctor?.name ?? "Unknown"} — {token.consultationType}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 w-full sm:w-auto">
        {token.status === "waiting" && (
          <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: token.id, status: "cancelled" })} className="flex-1 sm:flex-none text-xs">
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

function TokenForm({ doctors, onSuccess }: { doctors: any[]; onSuccess: () => void }) {
  const [form, setForm] = useState({
    patientName: "", age: "", cnic: "", contact: "",
    doctorId: "", consultationType: "general" as any, visitType: "new" as any,
  });
  const [cnicSearched, setCnicSearched] = useState(false);
  const utils = trpc.useUtils();

  const { data: existingPatient, refetch: searchPatient } = trpc.patients.getByCnic.useQuery(
    { cnic: form.cnic },
    { enabled: false }
  );

  const createToken = trpc.patients.createToken.useMutation({
    onSuccess: (data) => {
      toast.success(`Token #${String(data.tokenNumber).padStart(2, "0")} generated!`, {
        description: `Patient has been added to the queue.`,
      });
      utils.patients.getQueue.invalidate();
      onSuccess();
    },
    onError: (e) => toast.error(e.message),
  });

  const handleCnicSearch = async () => {
    if (!form.cnic) return;
    const result = await searchPatient();
    if (result.data) {
      setForm(f => ({ ...f, patientName: result.data!.name, age: String(result.data!.age), contact: result.data!.contact ?? "" }));
      setCnicSearched(true);
      toast.success("Patient found — details auto-filled");
    } else {
      toast.info("New patient — please fill in details");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.doctorId) { toast.error("Please select a doctor"); return; }
    createToken.mutate({
      patientName: form.patientName,
      age: parseInt(form.age),
      cnic: form.cnic,
      contact: form.contact || undefined,
      doctorId: parseInt(form.doctorId),
      consultationType: form.consultationType,
      visitType: form.visitType,
    });
  };

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }));

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mt-2">
      {/* CNIC with search */}
      <div className="space-y-1.5">
        <Label>CNIC (search existing patient)</Label>
        <div className="flex gap-2 flex-col sm:flex-row">
          <Input
            placeholder="XXXXX-XXXXXXX-X"
            value={form.cnic}
            onChange={set("cnic")}
            required
            className="flex-1"
          />
          <Button type="button" variant="outline" onClick={handleCnicSearch} className="shrink-0 gap-1.5 w-full sm:w-auto">
            <Search className="h-3.5 w-3.5" /> <span className="sm:inline">Search</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Patient Name</Label>
          <Input placeholder="Full name" value={form.patientName} onChange={set("patientName")} required />
        </div>
        <div className="space-y-1.5">
          <Label>Age</Label>
          <Input type="number" placeholder="25" min={0} max={150} value={form.age} onChange={set("age")} required />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Contact Number</Label>
        <Input placeholder="03XX-XXXXXXX" value={form.contact} onChange={set("contact")} />
      </div>

      <div className="space-y-1.5">
        <Label>Assign Doctor</Label>
        <Select value={form.doctorId} onValueChange={v => setForm(f => ({ ...f, doctorId: v }))}>
          <SelectTrigger><SelectValue placeholder="Select doctor" /></SelectTrigger>
          <SelectContent>
            {doctors.map(d => (
              <SelectItem key={d.id} value={String(d.id)}>
                Dr. {d.name} {d.specialization ? `— ${d.specialization}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Visit Type</Label>
          <Select value={form.visitType} onValueChange={v => setForm(f => ({ ...f, visitType: v as any }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="new">New Visit</SelectItem>
              <SelectItem value="follow_up">Follow-up</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Consultation Type</Label>
          <Select value={form.consultationType} onValueChange={v => setForm(f => ({ ...f, consultationType: v as any }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="general">General</SelectItem>
              <SelectItem value="follow_up">Follow-up</SelectItem>
              <SelectItem value="emergency">Emergency</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button type="submit" className="w-full" disabled={createToken.isPending}>
        {createToken.isPending ? "Generating..." : "Generate Token"}
      </Button>
    </form>
  );
}
