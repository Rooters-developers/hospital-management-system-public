import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Activity, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const [form, setForm] = useState({
    name: "", email: "", password: "", confirmPassword: "",
    role: "doctor" as "doctor" | "receptionist" | "pharmacist",
    specialization: "", qualification: "", cnic: "", fee: "",
  });

  const registerMutation = trpc.hmsAuth.register.useMutation({
    onSuccess: (data) => {
      if (data.requiresApproval) {
        toast.success("Registration submitted! Awaiting admin approval.");
      } else {
        toast.success("Registration successful! You can now log in.");
      }
      setLocation("/login");
    },
    onError: (err) => toast.error(err.message || "Registration failed"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) { toast.error("Passwords do not match"); return; }
    registerMutation.mutate({
      name: form.name, email: form.email, password: form.password,
      role: form.role,
      specialization: form.specialization || undefined,
      qualification: form.qualification || undefined,
      cnic: form.cnic || undefined,
      fee: form.fee ? parseFloat(form.fee) : undefined,
    });
  };

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }));

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-lg">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
            <Activity className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold">MediCare Clinic</span>
        </div>

        <div className="bg-card border rounded-2xl p-8 shadow-sm">
          <div className="mb-6">
            <h2 className="text-xl font-bold">Create Account</h2>
            <p className="text-sm text-muted-foreground mt-1">Register as clinic staff</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input placeholder="Dr. John Smith" value={form.name} onChange={set("name")} required />
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={form.role} onValueChange={(v: any) => setForm(f => ({ ...f, role: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="doctor">Doctor</SelectItem>
                    <SelectItem value="receptionist">Receptionist</SelectItem>
                    <SelectItem value="pharmacist">Pharmacist</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" placeholder="you@clinic.com" value={form.email} onChange={set("email")} required />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Password</Label>
                <Input type="password" placeholder="Min. 6 characters" value={form.password} onChange={set("password")} required minLength={6} />
              </div>
              <div className="space-y-1.5">
                <Label>Confirm Password</Label>
                <Input type="password" placeholder="Repeat password" value={form.confirmPassword} onChange={set("confirmPassword")} required />
              </div>
            </div>

            {form.role === "doctor" && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Specialization</Label>
                    <Input placeholder="e.g. Cardiology" value={form.specialization} onChange={set("specialization")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Qualification</Label>
                    <Input placeholder="e.g. MBBS, MD" value={form.qualification} onChange={set("qualification")} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>CNIC</Label>
                    <Input placeholder="XXXXX-XXXXXXX-X" value={form.cnic} onChange={set("cnic")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Consultation Fee (PKR)</Label>
                    <Input type="number" placeholder="500" value={form.fee} onChange={set("fee")} />
                  </div>
                </div>
              </>
            )}

            <Button type="submit" className="w-full h-11 mt-2" disabled={registerMutation.isPending}>
              {registerMutation.isPending ? "Registering..." : "Create Account"}
            </Button>
          </form>
        </div>

        <button onClick={() => setLocation("/login")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mt-4 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to login
        </button>
      </div>
    </div>
  );
}
