import { Layout } from "@/components/Layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";
import { Plus, Pencil, UserX, Scissors, Search, Phone } from "lucide-react";
import type { Worker } from "@shared/schema";

const schema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  phone: z.string().optional(),
  specialty: z.string().optional(),
  active: z.boolean().default(true),
});
type FormValues = z.infer<typeof schema>;

const specialties = ["Tukang Potong", "Penjahit", "Obras", "Finishing", "Quality Control", "Bordir", "Sablon"];

function WorkerForm({ defaultValues, onSuccess, onClose }: { defaultValues?: Partial<FormValues>; onSuccess: (d: FormValues) => void; onClose: () => void }) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues ?? { name: "", phone: "", specialty: "", active: true },
  });
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSuccess)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Nama Pekerja *</FormLabel><FormControl><Input data-testid="input-worker-name" placeholder="Nama lengkap" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem><FormLabel>No. Telepon</FormLabel><FormControl><Input data-testid="input-worker-phone" placeholder="081234567890" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="specialty" render={({ field }) => (
            <FormItem><FormLabel>Keahlian</FormLabel>
              <Select onValueChange={field.onChange} value={field.value ?? ""}>
                <FormControl><SelectTrigger data-testid="select-worker-specialty"><SelectValue placeholder="Pilih keahlian" /></SelectTrigger></FormControl>
                <SelectContent>
                  {specialties.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="active" render={({ field }) => (
          <FormItem className="flex items-center gap-3">
            <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-worker-active" /></FormControl>
            <FormLabel className="mb-0">Pekerja aktif</FormLabel>
          </FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
          <Button type="submit" data-testid="btn-save-worker">Simpan</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Pekerja() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editWorker, setEditWorker] = useState<Worker | null>(null);
  const [showInactive, setShowInactive] = useState(false);

  const { data: workers = [], isLoading } = useQuery<Worker[]>({ queryKey: ['/api/workers'] });

  const createMutation = useMutation({
    mutationFn: (data: FormValues) => apiRequest("POST", "/api/workers", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/workers'] }); setAddOpen(false); toast({ title: "Pekerja berhasil ditambahkan" }); },
    onError: () => toast({ title: "Gagal menyimpan", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: FormValues }) => apiRequest("PUT", `/api/workers/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/workers'] }); setEditWorker(null); toast({ title: "Data pekerja diperbarui" }); },
    onError: () => toast({ title: "Gagal memperbarui", variant: "destructive" }),
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/workers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/workers'] }); toast({ title: "Pekerja dinonaktifkan" }); },
  });

  const filtered = workers.filter(w => {
    if (!showInactive && !w.active) return false;
    return w.name.toLowerCase().includes(search.toLowerCase()) || w.specialty?.toLowerCase().includes(search.toLowerCase());
  });

  const activeCount = workers.filter(w => w.active).length;

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Pekerja</h1>
            <p className="text-sm text-gray-500 mt-1">{activeCount} pekerja aktif dari {workers.length} total</p>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-worker" className="gap-2"><Plus size={16} />Tambah Pekerja</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Tambah Pekerja Baru</DialogTitle></DialogHeader>
              <WorkerForm onSuccess={d => createMutation.mutate(d)} onClose={() => setAddOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input data-testid="input-search-worker" className="pl-9" placeholder="Cari pekerja..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Button variant={showInactive ? "default" : "outline"} size="sm" onClick={() => setShowInactive(!showInactive)} data-testid="btn-toggle-inactive">
            {showInactive ? "Sembunyikan Non-aktif" : "Tampilkan Non-aktif"}
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Memuat data...</div>
        ) : filtered.length === 0 ? (
          <Card className="shadow-sm border-0">
            <CardContent className="text-center py-12 text-gray-400">
              <Scissors className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">Belum ada pekerja</p>
              <p className="text-sm mt-1">Tambahkan pekerja untuk memulai produksi</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((w) => (
              <Card key={w.id} className={`shadow-sm border-0 hover:shadow-md transition-shadow ${!w.active ? 'opacity-60' : ''}`} data-testid={`card-worker-${w.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-sm">
                        {w.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{w.name}</p>
                        {w.specialty && <p className="text-xs text-gray-500">{w.specialty}</p>}
                      </div>
                    </div>
                    <Badge className={w.active ? "bg-green-100 text-green-800 border-0" : "bg-gray-100 text-gray-500 border-0"}>
                      {w.active ? "Aktif" : "Non-aktif"}
                    </Badge>
                  </div>
                  {w.phone && (
                    <p className="text-sm text-gray-500 flex items-center gap-1 mb-3">
                      <Phone size={12} />{w.phone}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mb-3">Bergabung: {formatDate(w.createdAt)}</p>
                  <div className="flex items-center gap-2 justify-end border-t pt-3">
                    <Dialog open={editWorker?.id === w.id} onOpenChange={(open) => !open && setEditWorker(null)}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" onClick={() => setEditWorker(w)} data-testid={`btn-edit-worker-${w.id}`} className="gap-1">
                          <Pencil size={12} />Edit
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Edit Data Pekerja</DialogTitle></DialogHeader>
                        <WorkerForm
                          defaultValues={{ name: w.name, phone: w.phone ?? "", specialty: w.specialty ?? "", active: w.active }}
                          onSuccess={d => updateMutation.mutate({ id: w.id, data: d })}
                          onClose={() => setEditWorker(null)}
                        />
                      </DialogContent>
                    </Dialog>
                    {w.active && (
                      <Button
                        variant="ghost" size="sm"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 gap-1"
                        onClick={() => { if (confirm(`Nonaktifkan ${w.name}?`)) deactivateMutation.mutate(w.id); }}
                        data-testid={`btn-deactivate-worker-${w.id}`}
                      >
                        <UserX size={12} />Non-aktifkan
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
