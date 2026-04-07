import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertWorker } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useWorkers() {
  return useQuery({
    queryKey: [api.workers.list.path],
    queryFn: async () => {
      const res = await fetch(api.workers.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch workers");
      return api.workers.list.responses[200].parse(await res.json());
    },
  });
}

export function useWorker(id: number) {
  return useQuery({
    queryKey: [api.workers.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      const url = buildUrl(api.workers.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch worker");
      return api.workers.get.responses[200].parse(await res.json());
    },
  });
}

export function useCreateWorker() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: InsertWorker) => {
      const res = await fetch(api.workers.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create worker");
      }
      return api.workers.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.workers.list.path] });
      toast({ title: "Berhasil", description: "Data penjahit berhasil ditambahkan" });
    },
    onError: (error) => {
      toast({ variant: "destructive", title: "Gagal", description: error.message });
    }
  });
}

export function useUpdateWorker() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertWorker>) => {
      const url = buildUrl(api.workers.update.path, { id });
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to update worker");
      return api.workers.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.workers.list.path] });
      toast({ title: "Berhasil", description: "Data penjahit berhasil diperbarui" });
    },
    onError: (error) => {
      toast({ variant: "destructive", title: "Gagal", description: error.message });
    }
  });
}

export function useDeleteWorker() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.workers.delete.path, { id });
      const res = await fetch(url, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete worker");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.workers.list.path] });
      toast({ title: "Berhasil", description: "Data penjahit dihapus" });
    },
    onError: (error) => {
      toast({ variant: "destructive", title: "Gagal", description: error.message });
    }
  });
}
