import { trpc } from "@/lib/trpc";
import { Activity, Printer } from "lucide-react";
import { useParams } from "wouter";

export default function PrescriptionPrintPage() {
  const params = useParams<{ consultationId: string }>();
  const consultationId = parseInt(params.consultationId ?? "0");

  const { data: prescriptions, isLoading: loadingRx } = trpc.consultations.getPrescriptions.useQuery({ consultationId });

  // We need to get consultation details - let's get it from history
  const { data: history } = trpc.consultations.getHistory.useQuery();
  const consult = history?.find((c: any) => c.id === consultationId);

  if (loadingRx) return <div className="flex items-center justify-center h-screen text-muted-foreground">Loading prescription...</div>;

  return (
    <div className="min-h-screen bg-gray-100 flex items-start justify-center p-8 print:bg-white print:p-0">
      <button
        onClick={() => window.print()}
        className="fixed top-4 right-4 flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium shadow-lg hover:bg-primary/90 transition-colors no-print"
      >
        <Printer className="h-4 w-4" /> Print
      </button>

      <div className="bg-white w-full max-w-lg shadow-xl rounded-2xl overflow-hidden print:shadow-none print:rounded-none">
        {/* Header */}
        <div className="border-b p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
                <Activity className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <p className="font-bold text-lg">MediCare Clinic</p>
                <p className="text-xs text-muted-foreground">Medical Prescription</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Date</p>
              <p className="text-sm font-medium">{new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Consultation info */}
          {consult && (
            <div className="grid grid-cols-2 gap-3 p-3 bg-muted/30 rounded-lg text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Diagnosis</p>
                <p className="font-medium">{consult.diagnosis ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Consultation ID</p>
                <p className="font-medium">#{String(consultationId).padStart(4, "0")}</p>
              </div>
              {consult.notes && (
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground">Notes</p>
                  <p className="text-sm">{consult.notes}</p>
                </div>
              )}
              {consult.followUpDate && (
                <div>
                  <p className="text-xs text-muted-foreground">Follow-up</p>
                  <p className="font-medium">{new Date(consult.followUpDate).toLocaleDateString()}</p>
                </div>
              )}
            </div>
          )}

          {/* Rx symbol */}
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-primary italic">Rx</span>
            <div className="flex-1 border-b" />
          </div>

          {/* Medicines */}
          <div className="space-y-3">
              {prescriptions?.map((p: any, i: number) => (
                <div key={i} className="flex gap-3 p-3 border rounded-lg">
                  <span className="text-sm font-bold text-primary w-5 shrink-0">{i + 1}.</span>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{p.medicine?.name ?? `Medicine #${p.medicineId}`} {p.medicine?.strength ? `(${p.medicine.strength})` : ""}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{p.dosage}</p>
                    {p.instructions && <p className="text-xs text-muted-foreground">{p.instructions}</p>}
                    <p className="text-xs font-medium mt-1">Qty: {p.quantity} {p.medicine?.baseUnit ?? "unit"}(s)</p>
                  </div>
                </div>
              ))}
          </div>

          {/* Footer */}
          <div className="border-t pt-4 flex justify-between items-end">
            <div>
              <p className="text-xs text-muted-foreground">Prescribed by</p>
              <p className="text-sm font-semibold">MediCare Clinic Physician</p>
            </div>
            <div className="text-right">
              <div className="border-t border-foreground/30 pt-1 mt-8 w-32">
                <p className="text-xs text-muted-foreground">Signature</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
