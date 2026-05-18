import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { Activity, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();

  const loginMutation = trpc.hmsAuth.login.useMutation({
    onSuccess: (user) => {
      utils.hmsAuth.me.invalidate();
      toast.success(`Welcome back, ${user.name}!`);
      setLocation("/");
    },
    onError: (err) => {
      toast.error(err.message || "Login failed. Please check your credentials.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast.error("Please fill in all fields"); return; }
    loginMutation.mutate({ email, password });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col w-[45%] bg-sidebar p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-20 left-20 w-64 h-64 rounded-full bg-primary blur-3xl" />
          <div className="absolute bottom-20 right-20 w-48 h-48 rounded-full bg-primary blur-3xl" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
              <Activity className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-sidebar-foreground">MediCare Clinic</span>
          </div>
          <div className="space-y-6">
            <h1 className="text-4xl font-bold text-sidebar-foreground leading-tight">
              Streamlined<br />Healthcare<br />Management
            </h1>
            <p className="text-sidebar-foreground/60 text-lg leading-relaxed">
              A comprehensive platform for managing patients, consultations, prescriptions, and pharmacy operations.
            </p>
          </div>
        </div>
        <div className="relative z-10 mt-auto space-y-3">
          {[
            { role: "Admin", desc: "Full system access & reports" },
            { role: "Doctor", desc: "Patient queue & consultations" },
            { role: "Receptionist", desc: "Token & patient management" },
            { role: "Pharmacist", desc: "Dispensing & inventory" },
          ].map(item => (
            <div key={item.role} className="flex items-center gap-3 p-3 rounded-lg bg-sidebar-accent/50">
              <div className="h-2 w-2 rounded-full bg-primary" />
              <span className="text-sm font-medium text-sidebar-foreground">{item.role}</span>
              <span className="text-xs text-sidebar-foreground/50 ml-auto">{item.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md space-y-6 sm:space-y-8">
          <div className="lg:hidden flex items-center gap-3 mb-6 sm:mb-8">
            <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
              <Activity className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold">MediCare Clinic</span>
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">Sign in to your account</h2>
            <p className="text-muted-foreground mt-1 sm:mt-1.5 text-xs sm:text-sm">Enter your credentials to access the system</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@clinic.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="pl-9 h-11"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="pl-9 pr-9 h-11"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-11 font-semibold text-base"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <div className="text-center">
            <span className="text-xs sm:text-sm text-muted-foreground">Don't have an account? </span>
            <button
              onClick={() => setLocation("/register")}
              className="text-xs sm:text-sm font-medium text-primary hover:underline"
            >
              Register
            </button>
          </div>

          {/* Demo credentials */}
          <div className="border rounded-lg p-3 sm:p-4 bg-muted/30">
            <p className="text-xs font-semibold text-muted-foreground mb-2">Demo Credentials</p>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {[
                { role: "Admin", email: "admin@clinic.com", pass: "admin123" },
                { role: "Doctor", email: "doctor@clinic.com", pass: "doctor123" },
                { role: "Receptionist", email: "receptionist@clinic.com", pass: "recept123" },
                { role: "Pharmacist", email: "pharmacist@clinic.com", pass: "pharma123" },
              ].map(c => (
                <button
                  key={c.role}
                  type="button"
                  onClick={() => { setEmail(c.email); setPassword(c.pass); }}
                  className="w-full text-left text-xs p-2 rounded hover:bg-accent transition-colors flex items-center gap-2 min-h-[36px]"
                >
                  <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold role-${c.role.toLowerCase()} whitespace-nowrap`}>{c.role}</span>
                  <span className="text-muted-foreground truncate text-[11px]">{c.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
