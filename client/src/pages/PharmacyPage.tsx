import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useHmsAuth } from "@/hooks/useHmsAuth";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, Package, Printer, Search } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function PharmacyPage() {
  const { user } = useHmsAuth();
  const [tokenInput, setTokenInput] = useState("");
  const [searchedToken, setSearchedToken] = useState<number | null>(null);
  const [taxRate, setTaxRate] = useState(0);
  const [, setLocation] = useLocation();

  const { data: prescription, isLoading, error, refetch } = trpc.pharmacy.getPrescriptionByToken.useQuery(
    { tokenNumber: searchedToken ?? 0 },
    { enabled: searchedToken !== null, retry: false }
  );

  const utils = trpc.useUtils();
  const dispenseMutation = trpc.pharmacy.dispense.useMutation({
    onSuccess: (data) => {
      toast.success(`Dispensed! Total: PKR ${data.totalAmount.toFixed(2)}`);
      utils.pharmacy.getPrescriptionByToken.invalidate();
      setLocation(`/receipt/${prescription?.token?.id}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(tokenInput);
    if (!num || num < 1) { toast.error("Enter a valid token number"); return; }
    setSearchedToken(num);
  };

  const handleDispense = () => {
    if (!prescription) return;
    const items = prescription.prescriptions.map(p => ({
      medicineId: p.medicineId,
      quantity: p.quantity,
      unitPrice: p.medicine?.price ?? 0,
    }));
    dispenseMutation.mutate({
      tokenId: prescription.token.id,
      patientId: prescription.patient?.id ?? 0,
      items,
      taxRate,
    });
  };

  const subtotal = prescription?.prescriptions.reduce((sum, p) => sum + (p.medicine?.price ?? 0) * p.quantity, 0) ?? 0;
  const tax = (subtotal * taxRate) / 100;
  const total = subtotal + tax;

  if (user?.role !== "pharmacist" && user?.role !== "admin") {
    return <div className="text-muted-foreground p-8">Access restricted to Pharmacists.</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Pharmacy Dispensing</h1>
        <p className="text-sm text-muted-foreground mt-1">Search prescription by token number to dispense medicines</p>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-5">
          <form onSubmit={handleSearch} className="flex gap-3">
            <div className="flex-1 space-y-1.5">
              <Label>Token Number</Label>
              <Input
                type="number"
                placeholder="Enter token number (e.g. 1, 2, 3...)"
                value={tokenInput}
                onChange={e => setTokenInput(e.target.value)}
                min={1}
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="gap-2 h-10" disabled={isLoading}>
                <Search className="h-4 w-4" />
                {isLoading ? "Searching..." : "Search"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Error */}
      {error && searchedToken !== null && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <p className="text-sm">{error.message}</p>
        </div>
      )}

      {/* Prescription details */}
      {prescription && (
        <div className="space-y-5">
          {/* Patient info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Patient Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: "Token", value: `#${String(prescription.token.tokenNumber).padStart(2, "0")}` },
                  { label: "Patient", value: prescription.patient?.name ?? "—" },
                  { label: "Age", value: prescription.patient?.age ? `${prescription.patient.age} years` : "—" },
                  { label: "Visit", value: prescription.token.visitType.replace("_", " ") },
                ].map(f => (
                  <div key={f.label}>
                    <p className="text-xs text-muted-foreground font-medium">{f.label}</p>
                    <p className="text-sm font-semibold mt-0.5 capitalize">{f.value}</p>
                  </div>
                ))}
              </div>
              {prescription.consultation.diagnosis && (
                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs text-muted-foreground font-medium">Diagnosis</p>
                  <p className="text-sm mt-0.5">{prescription.consultation.diagnosis}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Medicines */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Prescribed Medicines</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {prescription.prescriptions.map((p, i) => {
                  const med = p.medicine;
                  const isLowStock = (med?.stock ?? 0) < (med?.lowStockThreshold ?? 10);
                  const insufficient = (med?.stock ?? 0) < p.quantity;
                  return (
                    <div key={i} className={`p-3.5 rounded-xl border ${insufficient ? "border-destructive/30 bg-destructive/5" : "bg-muted/30"}`}>
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold">{med?.name}</p>
                            {med?.strength && <span className="text-xs text-muted-foreground">{med.strength}</span>}
                            {isLowStock && !insufficient && (
                              <Badge variant="outline" className="text-amber-600 border-amber-300 text-[10px]">Low Stock</Badge>
                            )}
                            {insufficient && (
                              <Badge variant="destructive" className="text-[10px]">Insufficient Stock</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{p.dosage}</p>
                          {p.instructions && <p className="text-xs text-muted-foreground">{p.instructions}</p>}
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold">PKR {((med?.price ?? 0) * p.quantity).toFixed(2)}</p>
                          <p className="text-xs text-muted-foreground">Qty: {p.quantity} × PKR {med?.price?.toFixed(2)}</p>
                          <p className="text-xs text-muted-foreground">Stock: {med?.stock} {med?.baseUnit}s</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Separator className="my-4" />

              {/* Bill summary */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">PKR {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Tax</span>
                    <div className="flex items-center gap-1">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={taxRate}
                        onChange={e => setTaxRate(parseFloat(e.target.value) || 0)}
                        className="h-6 w-16 text-xs px-2"
                      />
                      <span className="text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                  <span className="font-medium">PKR {tax.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span className="text-primary">PKR {total.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex gap-3 mt-5">
                <Button
                  className="flex-1 h-11 font-semibold"
                  onClick={handleDispense}
                  disabled={dispenseMutation.isPending || prescription.prescriptions.some(p => (p.medicine?.stock ?? 0) < p.quantity)}
                >
                  <Package className="h-4 w-4 mr-2" />
                  {dispenseMutation.isPending ? "Dispensing..." : "Dispense & Generate Receipt"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
