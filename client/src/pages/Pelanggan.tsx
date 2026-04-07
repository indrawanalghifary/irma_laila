import { Layout } from "@/components/Layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";
import { Plus, Pencil, Trash2, Users, Phone, Mail, MapPin, Search } from "lucide-react";
import type { Customer } from "@shared/schema";

const schema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  email: z.string().email("Email tidak valid").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

function CustomerForm({ defaultValues, onSuccess }: { defaultValues?: Partial<FormValues>; onSuccess: () => void }) {
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaultValues ?? { name: "", email: "", phone: "", address: "" } });
  const { toast } = useToast();
  const isEdit = !!defaultValues?.name;
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSuccess)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Nama Pelanggan *</FormLabel><FormControl><Input data-testid="input-customer-name" placeholder="PT. Maju Jaya" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem><FormLabel>Telepon</FormLabel><FormControl><Input data-testid="input-customer-phone" placeholder="081234567890" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem><FormLabel>Email</FormLabel><FormControl><Input data-testid="input-customer-email" placeholder="info@perusahaan.com" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="address" render={({ field }) => (
          <FormItem><FormLabel>Alamat</FormLabel><FormControl><Textarea data-testid="input-customer-address" placeholder="Jl. Contoh No. 1, Jakarta" rows={2} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" data-testid="btn-save-customer">Simpan</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Pelanggan() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const { data: customers = [], isLoading } = useQuery<Customer[]>({ queryKey: ['/api/customers'] });

  const createMutation = useMutation({
    mutationFn: (data: FormValues) => apiRequest("POST", "/api/customers", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/customers'] }); setAddOpen(false); toast({ title: "Pelanggan berhasil ditambahkan" }); },
    onError: () => toast({ title: "Gagal menyimpan", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: FormValues }) => apiRequest("PUT", `/api/customers/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/customers'] }); setEditCustomer(null); toast({ title: "Data pelanggan diperbarui" }); },
    onError: () => toast({ title: "Gagal memperbarui", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/customers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/customers'] }); toast({ title: "Pelanggan dihapus" }); },
    onError: () => toast({ title: "Gagal menghapus", variant: "destructive" }),
  });

  const filtered = customers.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search) || c.email?.toLowerCase().includes(search.toLowerCase()));

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Pelanggan</h1>
            <p className="text-sm text-gray-500 mt-1">{customers.length} pelanggan terdaftar</p>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-customer" className="gap-2"><Plus size={16} />Tambah Pelanggan</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Tambah Pelanggan Baru</DialogTitle></DialogHeader>
              <CustomerForm onSuccess={(data: any) => createMutation.mutate(data)} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input data-testid="input-search-customer" className="pl-9" placeholder="Cari pelanggan..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {/* Table */}
        <Card className="shadow-sm border-0">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 text-center text-gray-400">Memuat data...</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">Belum ada pelanggan</p>
                <p className="text-sm mt-1">Tambahkan pelanggan pertama Anda</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="text-left p-4 font-semibold text-gray-600">Nama</th>
                      <th className="text-left p-4 font-semibold text-gray-600">Telepon</th>
                      <th className="text-left p-4 font-semibold text-gray-600">Email</th>
                      <th className="text-left p-4 font-semibold text-gray-600">Alamat</th>
                      <th className="text-left p-4 font-semibold text-gray-600">Terdaftar</th>
                      <th className="p-4"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filtered.map((c) => (
                      <tr key={c.id} className="hover:bg-gray-50 transition-colors" data-testid={`row-customer-${c.id}`}>
                        <td className="p-4 font-medium text-gray-900">{c.name}</td>
                        <td className="p-4 text-gray-600">
                          {c.phone ? <span className="flex items-center gap-1"><Phone size={12} />{c.phone}</span> : '-'}
                        </td>
                        <td className="p-4 text-gray-600">
                          {c.email ? <span className="flex items-center gap-1"><Mail size={12} />{c.email}</span> : '-'}
                        </td>
                        <td className="p-4 text-gray-600 max-w-[200px] truncate">
                          {c.address ? <span className="flex items-center gap-1"><MapPin size={12} />{c.address}</span> : '-'}
                        </td>
                        <td className="p-4 text-gray-500">{formatDate(c.createdAt)}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-1 justify-end">
                            <Dialog open={editCustomer?.id === c.id} onOpenChange={(open) => !open && setEditCustomer(null)}>
                              <DialogTrigger asChild>
                                <Button variant="ghost" size="icon" onClick={() => setEditCustomer(c)} data-testid={`btn-edit-customer-${c.id}`}>
                                  <Pencil size={14} />
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader><DialogTitle>Edit Pelanggan</DialogTitle></DialogHeader>
                                <CustomerForm
                                  defaultValues={{ name: c.name, email: c.email ?? "", phone: c.phone ?? "", address: c.address ?? "" }}
                                  onSuccess={(data: any) => updateMutation.mutate({ id: c.id, data })}
                                />
                              </DialogContent>
                            </Dialog>
                            <Button
                              variant="ghost" size="icon"
                              className="text-red-500 hover:text-red-700 hover:bg-red-50"
                              onClick={() => { if (confirm(`Hapus ${c.name}?`)) deleteMutation.mutate(c.id); }}
                              data-testid={`btn-delete-customer-${c.id}`}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
