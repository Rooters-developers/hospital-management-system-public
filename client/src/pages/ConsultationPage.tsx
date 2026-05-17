import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useHmsAuth } from "@/hooks/useHmsAuth";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Plus, Printer, Trash2 } from "lucide-react";
import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { toast } from "sonner";

type PrescriptionItem = {
  medicineId: string;
  quantity: string;
  dosage: string;
  instructions: string;
};

export default function ConsultationPage() {
  const { user } = useHmsAuth();
  const params = useParams<{ tokenId: string }>();
  const tokenId = parseInt(params.tokenId ?? "0");
  const [, setLocation] = useLocation();

  const { data: token } = trpc.patients.getQueue.useQuery({ doctorId: user?.id }, {
    select: (tokens) => tokens.find(t => t.id === tokenId),
  });
  const { data: patient } = trpc.patients.getPatientById.useQuery(
    { id: token?.patientId ?? 0 },
    { enabled: !!token?.patientId }
  );
  const { data: medicines } = trpc.medicines.list.useQuery({ activeOnly: true });
  const { data: existingConsultation } = trpc.consultations.getByToken.useQuery({ tokenId });

  const [notes, setNotes] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([
    { medicineId: "", quantity: "1", dosage: "", instructions: "" }
  ]);

  const utils = trpc.useUtils();
  const createConsultation = trpc.consultations.create.useMutation({
    onSuccess: (data) => {
      toast.success("Consultation saved and prescription sent to pharmacy!");
      utils.patients.getQueue.invalidate();
      setLocation("/queue");
    },
    onError: (e) => toast.error(e.message),
  });

  const addPrescription = () => setPrescriptions(p => [...p, { medicineId: "", quantity: "1", dosage: "", instructions: "" }]);
  const removePrescription = (i: number) => setPrescriptions(p => p.filter((_, idx) => idx !== i));
  const updatePrescription = (i: number, field: keyof PrescriptionItem, value: string) =>
    setPrescriptions(p => p.map((item, idx) => idx === i ? { ...item, [field]: value } : item));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !patient) return;
    const validMeds = prescriptions.filter(p => p.medicineId && p.dosage);
    createConsultation.mutate({
      tokenId,
      patientId: patient.id,
      notes: notes || undefined,
      diagnosis: diagnosis || undefined,
      followUpDate: followUpDate ? new Date(followUpDate) : undefined,
      medicines: validMeds.map(p => ({
        medicineId: parseInt(p.medicineId),
        quantity: parseInt(p.quantity) || 1,
        dosage: p.dosage,
        instructions: p.instructions || undefined,
      })),
    });
  };

  if (existingConsultation?.status === "completed") {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <button onClick={() => setLocation("/queue")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Queue
        </button>
        <Card>
          <CardContent className="pt-6 text-center py-12">
            <p className="text-lg font-semibold text-green-600">Consultation Completed</p>
            <p className="text-sm text-muted-foreground mt-2">This patient has already been consulted.</p>
            <Button className="mt-4" variant="outline" onClick={() => window.open(`/prescription/${existingConsultation.id}`, "_blank")}>
              <Printer className="h-4 w-4 mr-2" /> Print Prescription
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button onClick={() => setLocation("/queue")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Queue
      </button>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Patient Consultation</h1>
          <p className="text-sm text-muted-foreground mt-1">Token #{String(token?.tokenNumber ?? 0).padStart(2, "0")}</p>
        </div>
      </div>

      {/* Patient info */}
      {patient && (
        <Card>
          <CardContent className="pt-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "Name", value: patient.name },
                { label: "Age", value: `${patient.age} years` },
                { label: "CNIC", value: patient.cnic },
                { label: "Contact", value: patient.contact ?? "—" },
              ].map(f => (
                <div key={f.label}>
                  <p className="text-xs text-muted-foreground font-medium">{f.label}</p>
                  <p className="text-sm font-medium mt-0.5">{f.value}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Clinical notes */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Clinical Notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Diagnosis</Label>
              <Input placeholder="Primary diagnosis" value={diagnosis} onChange={e => setDiagnosis(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Consultation Notes</Label>
              <Textarea placeholder="Symptoms, observations, examination findings..." value={notes} onChange={e => setNotes(e.target.value)} rows={4} />
            </div>
            <div className="space-y-1.5">
              <Label>Follow-up Date (optional)</Label>
              <Input type="date" value={followUpDate} onChange={e => setFollowUpDate(e.target.value)} min={new Date().toISOString().split("T")[0]} />
            </div>
          </CardContent>
        </Card>

        {/* Prescriptions */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Prescriptions</CardTitle>
              <Button type="button" size="sm" variant="outline" onClick={addPrescription} className="gap-1.5">
                <Plus className="h-3.5 w-3.5" /> Add Medicine
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {prescriptions.map((p, i) => (
              <div key={i} className="p-3 border rounded-lg bg-muted/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">Medicine {i + 1}</span>
                  {prescriptions.length > 1 && (
                    <button type="button" onClick={() => removePrescription(i)} className="text-destructive hover:text-destructive/80 transition-colors">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-xs">Medicine</Label>
                    <Select value={p.medicineId} onValueChange={v => updatePrescription(i, "medicineId", v)}>
                      <SelectTrigger><SelectValue placeholder="Select medicine" /></SelectTrigger>
                      <SelectContent>
                        {medicines?.map(m => (
                          <SelectItem key={m.id} value={String(m.id)}>
                            {m.name} {m.strength ? `(${m.strength})` : ""} — {m.stock} in stock
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Quantity</Label>
                    <Input type="number" min={1} value={p.quantity} onChange={e => updatePrescription(i, "quantity", e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Dosage</Label>
                    <Input placeholder="e.g. 1 tablet twice daily" value={p.dosage} onChange={e => updatePrescription(i, "dosage", e.target.value)} />
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-xs">Instructions (optional)</Label>
                    <Input placeholder="e.g. Take after meals" value={p.instructions} onChange={e => updatePrescription(i, "instructions", e.target.value)} />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Button type="submit" className="w-full h-11 font-semibold" disabled={createConsultation.isPending}>
          {createConsultation.isPending ? "Saving..." : "Complete Consultation & Send to Pharmacy"}
        </Button>
      </form>
    </div>
  );
}
