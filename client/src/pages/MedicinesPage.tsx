import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHmsAuth } from "@/hooks/useHmsAuth";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { AlertTriangle, Edit, Package, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const DOSAGE_FORMS = ["tablet", "capsule", "syrup", "injection", "cream", "drops", "inhaler", "other"] as const;
const BASE_UNITS = ["tablet", "capsule", "ml", "mg", "unit"] as const;
const CATEGORIES = ["Painkiller", "Antibiotic", "Vitamin", "Antacid", "Antihypertensive", "Antidiabetic", "Antihistamine", "Antifungal", "Antiviral", "Other"];

type MedicineForm = {
  name: string; genericName: string; brandName: string; strength: string;
  dosageForm: string; category: string; requiresRx: boolean;
  baseUnit: string; stock: string; lowStockThreshold: string; price: string;
  expiryDate: string; status: string;
};

const emptyForm: MedicineForm = {
  name: "", genericName: "", brandName: "", strength: "",
  dosageForm: "tablet", category: "", requiresRx: false,
  baseUnit: "tablet", stock: "0", lowStockThreshold: "10", price: "",
  expiryDate: "", status: "active",
};

export default function MedicinesPage() {
  const { user } = useHmsAuth();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editMed, setEditMed] = useState<any>(null);
  const [form, setForm] = useState<MedicineForm>(emptyForm);

  const { data: medicines, refetch } = trpc.medicines.list.useQuery({ activeOnly: false });
  const utils = trpc.useUtils();

  const createMedicine = trpc.medicines.create.useMutation({
    onSuccess: () => { toast.success("Medicine added"); refetch(); setOpen(false); setForm(emptyForm); },
    onError: (e) => toast.error(e.message),
  });

  const updateMedicine = trpc.medicines.update.useMutation({
    onSuccess: () => { toast.success("Medicine updated"); refetch(); setOpen(false); setEditMed(null); },
    onError: (e) => toast.error(e.message),
  });

  const deleteMedicine = trpc.medicines.delete.useMutation({
    onSuccess: () => { toast.success("Medicine deactivated"); refetch(); },
    onError: (e) => toast.error(e.message),
  });

  const filtered = medicines?.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    (m.genericName?.toLowerCase().includes(search.toLowerCase())) ||
    (m.category?.toLowerCase().includes(search.toLowerCase()))
  ) ?? [];

  const isAdmin = user?.role === "admin";

  const openEdit = (med: any) => {
    setEditMed(med);
    setForm({
      name: med.name, genericName: med.genericName ?? "", brandName: med.brandName ?? "",
      strength: med.strength ?? "", dosageForm: med.dosageForm, category: med.category ?? "",
      requiresRx: med.requiresRx, baseUnit: med.baseUnit, stock: String(med.stock),
      lowStockThreshold: String(med.lowStockThreshold), price: String(med.price),
      expiryDate: med.expiryDate ? new Date(med.expiryDate).toISOString().split("T")[0] : "",
      status: med.status,
    });
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name: form.name, genericName: form.genericName || undefined, brandName: form.brandName || undefined,
      strength: form.strength || undefined, dosageForm: form.dosageForm as any,
      category: form.category || undefined, requiresRx: form.requiresRx,
      baseUnit: form.baseUnit as any, stock: parseInt(form.stock) || 0,
      lowStockThreshold: parseInt(form.lowStockThreshold) || 10,
      price: parseFloat(form.price) || 0,
      expiryDate: form.expiryDate ? new Date(form.expiryDate) : undefined,
      status: form.status as any,
    };
    if (editMed) {
      updateMedicine.mutate({ id: editMed.id, ...data });
    } else {
      createMedicine.mutate(data);
    }
  };

  const set = (field: keyof MedicineForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }));

  return (
    <div className="space-y-4 md:space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Medicine Inventory</h1>
          <p className="text-sm text-muted-foreground mt-1">{medicines?.length ?? 0} medicines registered</p>
        </div>
        {isAdmin && (
          <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setEditMed(null); setForm(emptyForm); } }}>
            <DialogTrigger asChild>
              <Button className="gap-2 w-full sm:w-auto"><Plus className="h-4 w-4" /> Add Medicine</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editMed ? "Edit Medicine" : "Add New Medicine"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="col-span-1 sm:col-span-2 space-y-1.5">
                    <Label>Medicine Name *</Label>
                    <Input placeholder="e.g. Paracetamol" value={form.name} onChange={set("name")} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Generic Name</Label>
                    <Input placeholder="e.g. Acetaminophen" value={form.genericName} onChange={set("genericName")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Brand Name</Label>
                    <Input placeholder="e.g. Panadol" value={form.brandName} onChange={set("brandName")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Strength/Concentration</Label>
                    <Input placeholder="e.g. 500mg" value={form.strength} onChange={set("strength")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Dosage Form *</Label>
                    <Select value={form.dosageForm} onValueChange={v => setForm(f => ({ ...f, dosageForm: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {DOSAGE_FORMS.map(f => <SelectItem key={f} value={f} className="capitalize">{f}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Base Unit</Label>
                    <Select value={form.baseUnit} onValueChange={v => setForm(f => ({ ...f, baseUnit: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {BASE_UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Stock Quantity *</Label>
                    <Input type="number" placeholder="0" value={form.stock} onChange={set("stock")} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Low Stock Threshold</Label>
                    <Input type="number" placeholder="10" value={form.lowStockThreshold} onChange={set("lowStockThreshold")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Price (PKR) *</Label>
                    <Input type="number" step="0.01" placeholder="0.00" value={form.price} onChange={set("price")} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Expiry Date</Label>
                    <Input type="date" value={form.expiryDate} onChange={set("expiryDate")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2 col-span-1 sm:col-span-2">
                    <Checkbox id="rx" checked={form.requiresRx} onCheckedChange={c => setForm(f => ({ ...f, requiresRx: !!c }))} />
                    <Label htmlFor="rx" className="font-normal cursor-pointer">Requires Prescription (Rx)</Label>
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => { setOpen(false); setEditMed(null); setForm(emptyForm); }}>Cancel</Button>
                  <Button type="submit" disabled={createMedicine.isPending || updateMedicine.isPending}>
                    {editMed ? "Update" : "Add"} Medicine
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search medicines..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  {["Medicine", "Strength", "Form", "Category", "Stock", "Price", "Expiry", "Status", isAdmin ? "Actions" : ""].filter(Boolean).map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-muted-foreground">
                      <Package className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No medicines found</p>
                    </td>
                  </tr>
                ) : filtered.map(m => {
                  const isLow = m.stock <= m.lowStockThreshold;
                  const isExpired = m.expiryDate && new Date(m.expiryDate) < new Date();
                  return (
                    <tr key={m.id} className="border-b hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium">{m.name}</p>
                          {m.genericName && <p className="text-xs text-muted-foreground">{m.genericName}</p>}
                          {m.requiresRx && <span className="text-[10px] bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded font-semibold">Rx</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{m.strength ?? "—"}</td>
                      <td className="px-4 py-3 capitalize">{m.dosageForm}</td>
                      <td className="px-4 py-3 text-muted-foreground">{m.category ?? "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className={cn("font-semibold", isLow ? "text-amber-600" : "text-foreground")}>{m.stock}</span>
                          {isLow && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">PKR {m.price.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        {m.expiryDate ? (
                          <span className={cn("text-xs", isExpired ? "text-destructive font-semibold" : "text-muted-foreground")}>
                            {new Date(m.expiryDate).toLocaleDateString()}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium",
                          m.status === "active" ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400" : "bg-muted text-muted-foreground"
                        )}>
                          {m.status}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button onClick={() => openEdit(m)} className="p-1.5 rounded hover:bg-accent transition-colors" title="Edit">
                              <Edit className="h-3.5 w-3.5 text-muted-foreground" />
                            </button>
                            <button onClick={() => deleteMedicine.mutate({ id: m.id })} className="p-1.5 rounded hover:bg-destructive/10 transition-colors" title="Delete">
                              <Trash2 className="h-3.5 w-3.5 text-destructive/70" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No medicines found</p>
          </div>
        ) : (
          filtered.map(m => {
            const isLow = m.stock <= m.lowStockThreshold;
            const isExpired = m.expiryDate && new Date(m.expiryDate) < new Date();
            return (
              <Card key={m.id} className="overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{m.name}</p>
                      {m.genericName && <p className="text-xs text-muted-foreground">{m.genericName}</p>}
                    </div>
                    {m.requiresRx && <span className="text-[10px] bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">Rx</span>}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Strength</p>
                      <p className="font-medium">{m.strength ?? "—"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Form</p>
                      <p className="font-medium capitalize">{m.dosageForm}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Category</p>
                      <p className="font-medium">{m.category ?? "—"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Price</p>
                      <p className="font-medium">PKR {m.price.toFixed(2)}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="flex items-center gap-1.5">
                      <span className={cn("font-semibold text-sm", isLow ? "text-amber-600" : "text-foreground")}>{m.stock} {m.baseUnit}s</span>
                      {isLow && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                    </div>
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium",
                      m.status === "active" ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400" : "bg-muted text-muted-foreground"
                    )}>
                      {m.status}
                    </span>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-2 pt-2 border-t">
                      <Button variant="outline" size="sm" className="flex-1 h-8 text-xs" onClick={() => openEdit(m)}>
                        <Edit className="h-3 w-3 mr-1" /> Edit
                      </Button>
                      <Button variant="destructive" size="sm" className="flex-1 h-8 text-xs" onClick={() => deleteMedicine.mutate({ id: m.id })}>
                        <Trash2 className="h-3 w-3 mr-1" /> Delete
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
