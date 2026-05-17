import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";

export type HmsUser = {
  id: number;
  name: string;
  email: string;
  role: "admin" | "doctor" | "receptionist" | "pharmacist";
  isApproved: boolean;
  specialization?: string | null;
};

export function useHmsAuth() {
  const { data: user, isLoading, refetch } = trpc.hmsAuth.me.useQuery(undefined, {
    retry: false,
    staleTime: 30_000,
  });
  const logoutMutation = trpc.hmsAuth.logout.useMutation();
  const [, setLocation] = useLocation();

  const logout = async () => {
    await logoutMutation.mutateAsync();
    setLocation("/login");
  };

  return {
    user: user as HmsUser | null | undefined,
    loading: isLoading,
    isAuthenticated: !!user,
    logout,
    refetch,
  };
}
