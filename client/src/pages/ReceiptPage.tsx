import { trpc } from "@/lib/trpc";
import { Activity, Printer } from "lucide-react";
import { useParams } from "wouter";

export default function ReceiptPage() {
  const params = useParams<{ tokenId: string }>();
  const tokenId = parseInt(params.tokenId ?? "0");
  const { data, isLoading } = trpc.pharmacy.getReceipt.useQuery({ tokenId });

  if (isLoading) return <div className="flex items-center justify-center h-screen text-muted-foreground">Loading receipt...</div>;
  if (!data) return <div className="flex items-center justify-center h-screen text-muted-foreground">Receipt not found.</div>;

  const { sale, items, token, patient } = data;

  return (
    <div className="min-h-screen bg-gray-100 flex items-start justify-center p-8 print:bg-white print:p-0">
      {/* Print button */}
      <button
        onClick={() => window.print()}
        className="fixed top-4 right-4 flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium shadow-lg hover:bg-primary/90 transition-colors no-print"
      >
        <Printer className="h-4 w-4" /> Print Receipt
      </button>

      {/* Receipt */}
      <div className="bg-white w-full max-w-md shadow-xl rounded-2xl overflow-hidden print:shadow-none print:rounded-none print:max-w-full">
        {/* Header */}
        <div className="bg-primary p-6 text-primary-foreground text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Activity className="h-5 w-5" />
            <span className="text-lg font-bold">MediCare Clinic</span>
          </div>
          <p className="text-primary-foreground/70 text-xs">Pharmacy Receipt</p>
        </div>

        <div className="p-6 space-y-5">
          {/* Receipt info */}
          <div className="flex justify-between text-sm">
            <div>
              <p className="text-muted-foreground text-xs">Receipt No.</p>
              <p className="font-bold">#{String(sale.id).padStart(6, "0")}</p>
            </div>
            <div className="text-right">
              <p className="text-muted-foreground text-xs">Date</p>
              <p className="font-medium">{new Date(sale.dispensedAt ?? sale.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</p>
            </div>
          </div>

          {/* Patient info */}
          <div className="border rounded-lg p-3 bg-muted/30">
            <p className="text-xs font-semibold text-muted-foreground mb-2">PATIENT INFORMATION</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Name</p>
                <p className="font-medium">{patient?.name ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Token</p>
                <p className="font-medium">#{String(token?.tokenNumber ?? 0).padStart(2, "0")}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Age</p>
                <p className="font-medium">{patient?.age ?? "—"} years</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">CNIC</p>
                <p className="font-medium">{patient?.cnic ?? "—"}</p>
              </div>
            </div>
          </div>

          {/* Items */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2">DISPENSED MEDICINES</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-1.5 text-xs text-muted-foreground font-medium">Medicine</th>
                  <th className="text-center py-1.5 text-xs text-muted-foreground font-medium">Qty</th>
                  <th className="text-right py-1.5 text-xs text-muted-foreground font-medium">Price</th>
                  <th className="text-right py-1.5 text-xs text-muted-foreground font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={i} className="border-b border-dashed">
                    <td className="py-2">
                      <p className="font-medium">{item.medicine?.name}</p>
                      {item.medicine?.strength && <p className="text-xs text-muted-foreground">{item.medicine.strength}</p>}
                    </td>
                    <td className="py-2 text-center">{item.quantity}</td>
                    <td className="py-2 text-right">PKR {item.unitPrice.toFixed(2)}</td>
                    <td className="py-2 text-right font-medium">PKR {item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="border-t pt-3 space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>PKR {sale.subtotal.toFixed(2)}</span>
            </div>
            {sale.tax > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax</span>
                <span>PKR {sale.tax.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base border-t pt-2">
              <span>Total Paid</span>
              <span className="text-primary">PKR {sale.totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center pt-2 border-t">
            <p className="text-xs text-muted-foreground">Thank you for choosing MediCare Clinic</p>
            <p className="text-xs text-muted-foreground mt-0.5">Get well soon!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
