import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertJob, type JobResponse } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useJobs(filters?: { workerId?: string; status?: string }) {
  const queryKey = [api.jobs.list.path, filters?.workerId, filters?.status];
  
  return useQuery({
    queryKey,
    queryFn: async () => {
      let url = api.jobs.list.path + "?";
      if (filters?.workerId) url += `workerId=${filters.workerId}&`;
      if (filters?.status) url += `status=${filters.status}&`;
      
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch jobs");
      // Note: In a real app we'd define a stricter response schema for the joined data
      return await res.json() as JobResponse[];
    },
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertJob) => {
      const res = await fetch(api.jobs.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to assign job");
      return api.jobs.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.jobs.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
      toast({ title: "Berhasil", description: "Pekerjaan berhasil diberikan" });
    },
    onError: (error) => {
      toast({ variant: "destructive", title: "Gagal", description: error.message });
    }
  });
}

export function useUpdateJob() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & any) => {
      const url = buildUrl(api.jobs.update.path, { id });
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to update job");
      return api.jobs.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.jobs.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
      toast({ title: "Berhasil", description: "Progres pekerjaan diperbarui" });
    },
    onError: (error) => {
      toast({ variant: "destructive", title: "Gagal", description: error.message });
    }
  });
}

export function useDeleteJob() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.jobs.delete.path, { id });
      const res = await fetch(url, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete job");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.jobs.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
      toast({ title: "Berhasil", description: "Pekerjaan dihapus" });
    },
    onError: (error) => {
      toast({ variant: "destructive", title: "Gagal", description: error.message });
    }
  });
}
