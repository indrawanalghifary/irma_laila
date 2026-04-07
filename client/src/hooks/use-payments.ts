import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertPayment, type PaymentResponse } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function usePayments(filters?: { workerId?: string }) {
  const queryKey = [api.payments.list.path, filters?.workerId];
  
  return useQuery({
    queryKey,
    queryFn: async () => {
      let url = api.payments.list.path + "?";
      if (filters?.workerId) url += `workerId=${filters.workerId}&`;
      
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch payments");
      return await res.json() as PaymentResponse[];
    },
  });
}

export function useCreatePayment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertPayment) => {
      const res = await fetch(api.payments.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to record payment");
      return api.payments.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.payments.list.path] });
      toast({ title: "Berhasil", description: "Pembayaran tercatat" });
    },
    onError: (error) => {
      toast({ variant: "destructive", title: "Gagal", description: error.message });
    }
  });
}
