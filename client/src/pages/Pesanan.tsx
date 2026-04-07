import { Layout } from "@/components/Layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState, useMemo } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdvancedFilter, FilterField } from "@/components/AdvancedFilter";
import { useToast } from "@/hooks/use-toast";
import { formatIDR, formatDate, STATUS_LABELS, STATUS_COLORS } from "@/lib/format";
import { Plus, Trash2, ShoppingCart, Calendar, Package, Search } from "lucide-react";
import type { Customer } from "@shared/schema";

const itemSchema = z.object({ productId: z.coerce.number().min(1, "Pilih produk"), quantity: z.coerce.number().min(1), unitPrice: z.coerce.number().min(0) });
const orderSchema = z.object({
  customerId: z.coerce.number().min(1, "Pilih pelanggan"),
  orderNumber: z.string().min(1, "No. pesanan wajib diisi"),
  deadline: z.string().optional(),
  items: z.array(itemSchema).min(1, "Minimal 1 item pesanan"),
});
type OrderForm = z.infer<typeof orderSchema>;

const statusOptions = [
  { value: "pending", label: "Menunggu" },
  { value: "processing", label: "Diproses" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

const DEFAULT_FILTERS = { search: "", status: "all", customerId: "all", dateFrom: "", dateTo: "", minTotal: "", maxTotal: "" };

export default function Pesanan() {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const { data: orders = [], isLoading } = useQuery<any[]>({ queryKey: ['/api/orders'] });
  const { data: customers = [] } = useQuery<Customer[]>({ queryKey: ['/api/customers'] });
  const { data: products = [] } = useQuery<any[]>({ queryKey: ['/api/products'] });

  const orderNumber = `ORD-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(Date.now()).slice(-4)}`;

  const form = useForm<OrderForm>({
    resolver: zodResolver(orderSchema),
    defaultValues: { customerId: 0, orderNumber, deadline: "", items: [{ productId: 0, quantity: 1, unitPrice: 0 }] },
  });
  const { fields: itemFields, append: addItem, remove: removeItem } = useFieldArray({ control: form.control, name: "items" });

  const createMutation = useMutation({
    mutationFn: (data: OrderForm) => apiRequest("POST", "/api/orders", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      setAddOpen(false);
      form.reset({ customerId: 0, orderNumber: `ORD-${Date.now()}`, deadline: "", items: [{ productId: 0, quantity: 1, unitPrice: 0 }] });
      toast({ title: "Pesanan berhasil dibuat" });
    },
    onError: (e: any) => toast({ title: "Gagal membuat pesanan", description: e.message, variant: "destructive" }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => apiRequest("PATCH", `/api/orders/${id}/status`, { status }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/orders'] }); queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] }); toast({ title: "Status pesanan diperbarui" }); },
  });

  const setFilter = (key: keyof typeof DEFAULT_FILTERS, value: string) =>
    setFilters(f => ({ ...f, [key]: value }));

  const activeFilterCount = Object.entries(filters).filter(([k, v]) => v && v !== "all" && v !== "").length;

  const filtered = useMemo(() => {
    return orders.filter((o: any) => {
      const q = filters.search.toLowerCase();
      if (q && !o.orderNumber.toLowerCase().includes(q) && !o.customer?.name.toLowerCase().includes(q)) return false;
      if (filters.status !== "all" && o.status !== filters.status) return false;
      if (filters.customerId !== "all" && String(o.customerId) !== filters.customerId) return false;
      if (filters.dateFrom && new Date(o.createdAt) < new Date(filters.dateFrom)) return false;
      if (filters.dateTo && new Date(o.createdAt) > new Date(filters.dateTo + "T23:59:59")) return false;
      if (filters.minTotal && o.totalPrice < Number(filters.minTotal)) return false;
      if (filters.maxTotal && o.totalPrice > Number(filters.maxTotal)) return false;
      return true;
    });
  }, [orders, filters]);

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Pesanan</h1>
            <p className="text-sm text-gray-500 mt-1">{orders.length} total pesanan</p>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-order" className="gap-2" disabled={customers.length === 0 || products.length === 0}>
                <Plus size={16} />Buat Pesanan
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Buat Pesanan Baru</DialogTitle></DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(d => createMutation.mutate(d))} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="customerId" render={({ field }) => (
                      <FormItem><FormLabel>Pelanggan *</FormLabel>
                        <Select onValueChange={v => field.onChange(Number(v))} value={String(field.value || "")}>
                          <FormControl><SelectTrigger data-testid="select-order-customer"><SelectValue placeholder="Pilih pelanggan" /></SelectTrigger></FormControl>
                          <SelectContent>{customers.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
                        </Select><FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="orderNumber" render={({ field }) => (
                      <FormItem><FormLabel>No. Pesanan *</FormLabel><FormControl><Input data-testid="input-order-number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="deadline" render={({ field }) => (
                    <FormItem><FormLabel>Target Selesai</FormLabel><FormControl><Input type="date" data-testid="input-order-deadline" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <FormLabel className="text-base font-semibold">Item Pesanan *</FormLabel>
                      <Button type="button" variant="outline" size="sm" onClick={() => addItem({ productId: 0, quantity: 1, unitPrice: 0 })} data-testid="btn-add-order-item">
                        <Plus size={12} className="mr-1" />Tambah Item
                      </Button>
                    </div>
                    <div className="space-y-2 border rounded-lg p-3 bg-gray-50">
                      {itemFields.map((field, i) => (
                        <div key={field.id} className="flex items-center gap-2 bg-white rounded-lg p-2 border">
                          <FormField control={form.control} name={`items.${i}.productId`} render={({ field }) => (
                            <FormItem className="flex-1 mb-0">
                              <Select onValueChange={v => field.onChange(Number(v))} value={String(field.value || "")}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Pilih produk" /></SelectTrigger></FormControl>
                                <SelectContent>{products.map((p: any) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
                              </Select>
                            </FormItem>
                          )} />
                          <FormField control={form.control} name={`items.${i}.quantity`} render={({ field }) => (
                            <FormItem className="w-20 mb-0"><FormControl><Input type="number" min="1" placeholder="Qty" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={form.control} name={`items.${i}.unitPrice`} render={({ field }) => (
                            <FormItem className="w-32 mb-0"><FormControl><Input type="number" placeholder="Harga/pcs" {...field} /></FormControl></FormItem>
                          )} />
                          <Button type="button" variant="ghost" size="icon" className="flex-shrink-0 text-red-400" onClick={() => removeItem(i)}><Trash2 size={14} /></Button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Batal</Button>
                    <Button type="submit" disabled={createMutation.isPending} data-testid="btn-save-order">Buat Pesanan</Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {customers.length === 0 && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardContent className="p-4 text-sm text-yellow-800">⚠️ Tambahkan pelanggan terlebih dahulu sebelum membuat pesanan.</CardContent>
          </Card>
        )}

        {/* Search + Advanced Filter */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              className="pl-9"
              placeholder="Cari no. pesanan atau nama pelanggan..."
              value={filters.search}
              onChange={e => setFilter("search", e.target.value)}
              data-testid="input-search-order"
            />
          </div>

          <AdvancedFilter
            activeCount={activeFilterCount}
            onReset={() => setFilters(DEFAULT_FILTERS)}
            resultCount={filtered.length}
          >
            <FilterField label="Status">
              <Select value={filters.status} onValueChange={v => setFilter("status", v)}>
                <SelectTrigger data-testid="filter-status" className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  {statusOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Pelanggan">
              <Select value={filters.customerId} onValueChange={v => setFilter("customerId", v)}>
                <SelectTrigger data-testid="filter-customer" className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Pelanggan</SelectItem>
                  {customers.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Dari Tanggal">
              <Input type="date" className="h-9 text-sm" value={filters.dateFrom} onChange={e => setFilter("dateFrom", e.target.value)} data-testid="filter-date-from" />
            </FilterField>

            <FilterField label="Sampai Tanggal">
              <Input type="date" className="h-9 text-sm" value={filters.dateTo} onChange={e => setFilter("dateTo", e.target.value)} data-testid="filter-date-to" />
            </FilterField>

            <FilterField label="Nilai Min (Rp)">
              <Input type="number" className="h-9 text-sm" placeholder="0" value={filters.minTotal} onChange={e => setFilter("minTotal", e.target.value)} data-testid="filter-min-total" />
            </FilterField>

            <FilterField label="Nilai Max (Rp)">
              <Input type="number" className="h-9 text-sm" placeholder="∞" value={filters.maxTotal} onChange={e => setFilter("maxTotal", e.target.value)} data-testid="filter-max-total" />
            </FilterField>
          </AdvancedFilter>
        </div>

        {/* Orders List */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Memuat data...</div>
        ) : filtered.length === 0 ? (
          <Card className="shadow-sm border-0">
            <CardContent className="text-center py-12 text-gray-400">
              <ShoppingCart className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">{orders.length === 0 ? "Belum ada pesanan" : "Tidak ada pesanan yang cocok dengan filter"}</p>
              {orders.length > 0 && <Button variant="link" onClick={() => setFilters(DEFAULT_FILTERS)} className="text-sm mt-1">Reset filter</Button>}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((order: any) => (
              <Card key={order.id} className="shadow-sm border-0 hover:shadow-md transition-shadow" data-testid={`card-order-${order.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between flex-wrap gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-gray-900">{order.orderNumber}</span>
                        <Badge className={`text-xs ${STATUS_COLORS[order.status]} border-0`}>{STATUS_LABELS[order.status]}</Badge>
                      </div>
                      <p className="text-sm text-gray-600 font-medium">{order.customer?.name}</p>
                      {order.deadline && (
                        <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                          <Calendar size={11} />Target: {formatDate(order.deadline)}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">{formatIDR(order.totalPrice)}</p>
                      <p className="text-xs text-gray-400">{formatDate(order.createdAt)}</p>
                    </div>
                  </div>
                  {order.items && order.items.length > 0 && (
                    <div className="mt-3 pt-3 border-t">
                      <p className="text-xs font-semibold text-gray-500 mb-2 flex items-center gap-1"><Package size={12} />ITEM PESANAN</p>
                      <div className="space-y-1">
                        {order.items.map((row: any) => (
                          <div key={row.item.id} className="flex justify-between text-sm">
                            <span className="text-gray-700">{row.product.name}</span>
                            <span className="text-gray-500">{row.item.quantity.toLocaleString('id-ID')} pcs × {formatIDR(row.item.unitPrice)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-3 pt-3 border-t flex items-center justify-between">
                    <p className="text-xs text-gray-500">Update status:</p>
                    <div className="flex gap-1.5 flex-wrap">
                      {statusOptions.filter(s => s.value !== order.status).map(s => (
                        <Button key={s.value} variant="outline" size="sm" className="text-xs h-7"
                          onClick={() => updateStatusMutation.mutate({ id: order.id, status: s.value })}
                          data-testid={`btn-status-${order.id}-${s.value}`}>{s.label}</Button>
                      ))}
                    </div>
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
