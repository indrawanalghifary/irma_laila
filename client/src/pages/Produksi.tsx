import { Layout } from "@/components/Layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdvancedFilter, FilterField } from "@/components/AdvancedFilter";
import { useToast } from "@/hooks/use-toast";
import { formatIDR, STATUS_LABELS, STATUS_COLORS } from "@/lib/format";
import { Plus, Factory, User, CheckCircle, AlertTriangle, Search } from "lucide-react";
import type { Worker } from "@shared/schema";

const taskSchema = z.object({
  orderItemId: z.coerce.number().min(1, "Pilih item pesanan"),
  stepId: z.coerce.number().min(1, "Pilih langkah produksi"),
  workerId: z.coerce.number().min(1, "Pilih pekerja"),
  targetQuantity: z.coerce.number().min(1, "Target harus > 0"),
});
const progressSchema = z.object({
  completedQuantity: z.coerce.number().min(0),
  rejectQuantity: z.coerce.number().min(0),
});

type TaskForm = z.infer<typeof taskSchema>;
type ProgressForm = z.infer<typeof progressSchema>;

const DEFAULT_FILTERS = { search: "", workerId: "all", productName: "all", stepName: "all", minProgress: "", hasReject: "all" };

export default function Produksi() {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [progressTask, setProgressTask] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const { data: tasks = [], isLoading } = useQuery<any[]>({ queryKey: ['/api/tasks'] });
  const { data: workers = [] } = useQuery<Worker[]>({ queryKey: ['/api/workers'] });
  const { data: orders = [] } = useQuery<any[]>({ queryKey: ['/api/orders'] });
  const { data: products = [] } = useQuery<any[]>({ queryKey: ['/api/products'] });

  const form = useForm<TaskForm>({ resolver: zodResolver(taskSchema), defaultValues: { orderItemId: 0, stepId: 0, workerId: 0, targetQuantity: 100 } });
  const progressForm = useForm<ProgressForm>({ resolver: zodResolver(progressSchema), defaultValues: { completedQuantity: 0, rejectQuantity: 0 } });

  const allOrderItems = orders.flatMap((o: any) =>
    (o.items ?? []).map((row: any) => ({ id: row.item.id, label: `${o.orderNumber} - ${row.product.name} (${row.item.quantity} pcs)`, productId: row.item.productId }))
  );
  const watchedOrderItemId = form.watch("orderItemId");
  const selectedOrderItem = allOrderItems.find(i => i.id === watchedOrderItemId);
  const selectedProduct = products.find((p: any) => p.id === selectedOrderItem?.productId);
  const availableSteps = selectedProduct?.steps ?? [];

  const createMutation = useMutation({
    mutationFn: (data: TaskForm) => apiRequest("POST", "/api/tasks", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/tasks'] }); queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] }); setAddOpen(false); form.reset(); toast({ title: "Tugas produksi dibuat" }); },
    onError: () => toast({ title: "Gagal membuat tugas", variant: "destructive" }),
  });
  const progressMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ProgressForm }) => apiRequest("PATCH", `/api/tasks/${id}/progress`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/tasks'] }); queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] }); setProgressTask(null); toast({ title: "Progress diperbarui" }); },
    onError: () => toast({ title: "Gagal memperbarui progress", variant: "destructive" }),
  });

  const setFilter = (key: keyof typeof DEFAULT_FILTERS, value: string) => setFilters(f => ({ ...f, [key]: value }));
  const activeFilterCount = Object.entries(filters).filter(([k, v]) => v && v !== "all" && v !== "").length;

  // Unique values for filter dropdowns
  const uniqueProducts = useMemo(() => [...new Set(tasks.map((t: any) => t.product?.name).filter(Boolean))], [tasks]);
  const uniqueSteps = useMemo(() => [...new Set(tasks.map((t: any) => t.step?.name).filter(Boolean))], [tasks]);

  const filtered = useMemo(() => {
    return tasks.filter((t: any) => {
      if (activeTab !== "all" && t.status !== activeTab) return false;
      const q = filters.search.toLowerCase();
      if (q && !t.product?.name.toLowerCase().includes(q) && !t.worker?.name.toLowerCase().includes(q) && !t.step?.name.toLowerCase().includes(q)) return false;
      if (filters.workerId !== "all" && String(t.workerId) !== filters.workerId) return false;
      if (filters.productName !== "all" && t.product?.name !== filters.productName) return false;
      if (filters.stepName !== "all" && t.step?.name !== filters.stepName) return false;
      if (filters.minProgress) {
        const pct = t.targetQuantity > 0 ? (t.completedQuantity / t.targetQuantity) * 100 : 0;
        if (pct < Number(filters.minProgress)) return false;
      }
      if (filters.hasReject === "yes" && t.rejectQuantity <= 0) return false;
      if (filters.hasReject === "no" && t.rejectQuantity > 0) return false;
      return true;
    });
  }, [tasks, activeTab, filters]);

  const counts = {
    all: tasks.length,
    pending: tasks.filter((t: any) => t.status === 'pending').length,
    in_progress: tasks.filter((t: any) => t.status === 'in_progress').length,
    completed: tasks.filter((t: any) => t.status === 'completed').length,
  };

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Produksi</h1>
            <p className="text-sm text-gray-500 mt-1">Kelola tugas & progress produksi</p>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-task" className="gap-2" disabled={orders.length === 0 || workers.length === 0}>
                <Plus size={16} />Buat Tugas
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Buat Tugas Produksi</DialogTitle></DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
                  <FormField control={form.control} name="orderItemId" render={({ field }) => (
                    <FormItem><FormLabel>Item Pesanan *</FormLabel>
                      <Select onValueChange={v => { field.onChange(Number(v)); form.setValue("stepId", 0); }} value={String(field.value || "")}>
                        <FormControl><SelectTrigger data-testid="select-task-order-item"><SelectValue placeholder="Pilih item pesanan" /></SelectTrigger></FormControl>
                        <SelectContent>{allOrderItems.map(i => <SelectItem key={i.id} value={String(i.id)}>{i.label}</SelectItem>)}</SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="stepId" render={({ field }) => (
                    <FormItem><FormLabel>Langkah Produksi *</FormLabel>
                      <Select onValueChange={v => field.onChange(Number(v))} value={String(field.value || "")} disabled={availableSteps.length === 0}>
                        <FormControl><SelectTrigger data-testid="select-task-step"><SelectValue placeholder={availableSteps.length === 0 ? "Pilih item dulu" : "Pilih langkah"} /></SelectTrigger></FormControl>
                        <SelectContent>{availableSteps.map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.sequence}. {s.name} ({formatIDR(s.pieceRate)}/pcs)</SelectItem>)}</SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="workerId" render={({ field }) => (
                    <FormItem><FormLabel>Pekerja *</FormLabel>
                      <Select onValueChange={v => field.onChange(Number(v))} value={String(field.value || "")}>
                        <FormControl><SelectTrigger data-testid="select-task-worker"><SelectValue placeholder="Pilih pekerja" /></SelectTrigger></FormControl>
                        <SelectContent>{workers.filter((w: any) => w.active).map(w => <SelectItem key={w.id} value={String(w.id)}>{w.name}{w.specialty ? ` (${w.specialty})` : ''}</SelectItem>)}</SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="targetQuantity" render={({ field }) => (
                    <FormItem><FormLabel>Target Jumlah (pcs) *</FormLabel><FormControl><Input type="number" min="1" data-testid="input-task-target" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Batal</Button>
                    <Button type="submit" disabled={createMutation.isPending} data-testid="btn-save-task">Buat Tugas</Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {(orders.length === 0 || workers.length === 0) && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardContent className="p-4 text-sm text-yellow-800">
              ⚠️ {orders.length === 0 ? "Buat pesanan terlebih dahulu. " : ""}{workers.length === 0 ? "Tambahkan pekerja terlebih dahulu." : ""}
            </CardContent>
          </Card>
        )}

        {/* Search + Advanced Filter */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input className="pl-9" placeholder="Cari produk, pekerja, atau langkah produksi..." value={filters.search}
              onChange={e => setFilter("search", e.target.value)} data-testid="input-search-task" />
          </div>
          <AdvancedFilter activeCount={activeFilterCount} onReset={() => setFilters(DEFAULT_FILTERS)} resultCount={filtered.length}>
            <FilterField label="Pekerja">
              <Select value={filters.workerId} onValueChange={v => setFilter("workerId", v)}>
                <SelectTrigger className="h-9 text-sm" data-testid="filter-task-worker"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Pekerja</SelectItem>
                  {workers.map(w => <SelectItem key={w.id} value={String(w.id)}>{w.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField label="Produk">
              <Select value={filters.productName} onValueChange={v => setFilter("productName", v)}>
                <SelectTrigger className="h-9 text-sm" data-testid="filter-task-product"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Produk</SelectItem>
                  {uniqueProducts.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField label="Langkah Produksi">
              <Select value={filters.stepName} onValueChange={v => setFilter("stepName", v)}>
                <SelectTrigger className="h-9 text-sm" data-testid="filter-task-step"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Langkah</SelectItem>
                  {uniqueSteps.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField label="Progress Min (%)">
              <Input type="number" min="0" max="100" className="h-9 text-sm" placeholder="0" value={filters.minProgress}
                onChange={e => setFilter("minProgress", e.target.value)} data-testid="filter-task-progress" />
            </FilterField>
            <FilterField label="Ada Reject?">
              <Select value={filters.hasReject} onValueChange={v => setFilter("hasReject", v)}>
                <SelectTrigger className="h-9 text-sm" data-testid="filter-task-reject"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua</SelectItem>
                  <SelectItem value="yes">Ada Reject</SelectItem>
                  <SelectItem value="no">Tidak Ada Reject</SelectItem>
                </SelectContent>
              </Select>
            </FilterField>
          </AdvancedFilter>
        </div>

        <Tabs value={activeTab} onValueChange={v => setActiveTab(v)}>
          <TabsList>
            <TabsTrigger value="all">Semua ({counts.all})</TabsTrigger>
            <TabsTrigger value="pending">Menunggu ({counts.pending})</TabsTrigger>
            <TabsTrigger value="in_progress">Berjalan ({counts.in_progress})</TabsTrigger>
            <TabsTrigger value="completed">Selesai ({counts.completed})</TabsTrigger>
          </TabsList>
          <TabsContent value={activeTab} className="mt-4">
            {isLoading ? (
              <div className="text-center py-12 text-gray-400">Memuat data...</div>
            ) : filtered.length === 0 ? (
              <Card className="shadow-sm border-0">
                <CardContent className="text-center py-12 text-gray-400">
                  <Factory className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">{tasks.length === 0 ? "Belum ada tugas produksi" : "Tidak ada tugas yang cocok"}</p>
                  {tasks.length > 0 && <Button variant="link" onClick={() => setFilters(DEFAULT_FILTERS)} className="text-sm mt-1">Reset filter</Button>}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filtered.map((task: any) => {
                  const pct = task.targetQuantity > 0 ? Math.round((task.completedQuantity / task.targetQuantity) * 100) : 0;
                  const earned = task.completedQuantity * (task.step?.pieceRate ?? 0);
                  const rejectRate = (task.completedQuantity + task.rejectQuantity) > 0 ? Math.round((task.rejectQuantity / (task.completedQuantity + task.rejectQuantity)) * 100) : 0;
                  return (
                    <Card key={task.id} className="shadow-sm border-0 hover:shadow-md transition-shadow" data-testid={`card-task-${task.id}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between flex-wrap gap-3 mb-3">
                          <div>
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="font-bold text-gray-900">{task.product?.name}</span>
                              <span className="text-gray-400">›</span>
                              <span className="text-sm font-medium text-blue-700">{task.step?.name}</span>
                              <Badge className={`text-xs ${STATUS_COLORS[task.status]} border-0`}>{STATUS_LABELS[task.status]}</Badge>
                            </div>
                            <p className="text-sm text-gray-600 flex items-center gap-1">
                              <User size={12} />{task.worker?.name}
                              {task.worker?.specialty && <span className="text-gray-400">· {task.worker.specialty}</span>}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-gray-900">{task.completedQuantity}/{task.targetQuantity} pcs</p>
                            <p className="text-xs text-green-600 font-semibold">{formatIDR(earned)} earned</p>
                            {task.rejectQuantity > 0 && (
                              <p className="text-xs text-red-500 flex items-center gap-0.5 justify-end">
                                <AlertTriangle size={10} />{task.rejectQuantity} reject ({rejectRate}%)
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
                          <span>Progress</span>
                          <span className={pct >= 100 ? 'text-green-600 font-bold' : ''}>{pct}%</span>
                        </div>
                        <Progress value={pct} className="h-2 mb-3" />
                        {task.status !== 'completed' && (
                          <div className="flex justify-end">
                            <Button variant="outline" size="sm" className="gap-1 text-xs"
                              onClick={() => { setProgressTask(task); progressForm.reset({ completedQuantity: task.completedQuantity, rejectQuantity: task.rejectQuantity }); }}
                              data-testid={`btn-update-progress-${task.id}`}>
                              <CheckCircle size={12} />Update Progress
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Progress Dialog */}
        <Dialog open={!!progressTask} onOpenChange={(open) => !open && setProgressTask(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Progress: {progressTask?.product?.name} › {progressTask?.step?.name}</DialogTitle>
            </DialogHeader>
            <div className="mb-4 p-3 bg-blue-50 rounded-lg text-sm">
              <p className="text-blue-800 font-medium">Pekerja: {progressTask?.worker?.name}</p>
              <p className="text-blue-600">Target: {progressTask?.targetQuantity} pcs | Tarif: {formatIDR(progressTask?.step?.pieceRate ?? 0)}/pcs</p>
            </div>
            <Form {...progressForm}>
              <form onSubmit={progressForm.handleSubmit(d => progressMutation.mutate({ id: progressTask!.id, data: d }))} className="space-y-4">
                <FormField control={progressForm.control} name="completedQuantity" render={({ field }) => (
                  <FormItem><FormLabel>Jumlah Selesai (pcs) *</FormLabel>
                    <FormControl><Input type="number" min="0" max={progressTask?.targetQuantity} data-testid="input-completed-qty" {...field} /></FormControl><FormMessage />
                  </FormItem>
                )} />
                <FormField control={progressForm.control} name="rejectQuantity" render={({ field }) => (
                  <FormItem><FormLabel>Jumlah Reject/Cacat (pcs)</FormLabel>
                    <FormControl><Input type="number" min="0" data-testid="input-reject-qty" {...field} /></FormControl><FormMessage />
                  </FormItem>
                )} />
                {(() => {
                  const completed = progressForm.watch("completedQuantity") || 0;
                  const rate = progressTask?.step?.pieceRate ?? 0;
                  return (
                    <div className="p-3 bg-green-50 rounded-lg">
                      <p className="text-sm text-green-700 font-semibold">Upah dihitung: {formatIDR(completed * rate)}</p>
                    </div>
                  );
                })()}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setProgressTask(null)}>Batal</Button>
                  <Button type="submit" disabled={progressMutation.isPending} data-testid="btn-save-progress">Simpan Progress</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
