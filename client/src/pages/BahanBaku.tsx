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
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdvancedFilter, FilterField } from "@/components/AdvancedFilter";
import { useToast } from "@/hooks/use-toast";
import { formatIDR, formatDateTime } from "@/lib/format";
import { Plus, AlertTriangle, Warehouse, ArrowUp, ArrowDown, RefreshCw, Search } from "lucide-react";
import type { Material } from "@shared/schema";

const materialSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  unit: z.string().min(1, "Satuan wajib diisi"),
  stock: z.coerce.number().min(0),
  minStock: z.coerce.number().min(0),
  pricePerUnit: z.coerce.number().min(0),
});
const logSchema = z.object({
  type: z.enum(["in", "out", "adjustment"]),
  quantity: z.coerce.number().min(0.01, "Jumlah harus lebih dari 0"),
  notes: z.string().optional(),
});

type MaterialForm = z.infer<typeof materialSchema>;
type LogForm = z.infer<typeof logSchema>;

const DEFAULT_STOCK_FILTERS = { search: "", unit: "all", stockStatus: "all", minPrice: "", maxPrice: "" };
const DEFAULT_LOG_FILTERS = { search: "", logType: "all", dateFrom: "", dateTo: "" };

export default function BahanBaku() {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [logMaterial, setLogMaterial] = useState<Material | null>(null);
  const [stockFilters, setStockFilters] = useState(DEFAULT_STOCK_FILTERS);
  const [logFilters, setLogFilters] = useState(DEFAULT_LOG_FILTERS);

  const { data: materials = [], isLoading } = useQuery<Material[]>({ queryKey: ['/api/materials'] });
  const { data: logs = [] } = useQuery<any[]>({ queryKey: ['/api/inventory-logs'] });

  const matForm = useForm<MaterialForm>({ resolver: zodResolver(materialSchema), defaultValues: { name: "", unit: "meter", stock: 0, minStock: 0, pricePerUnit: 0 } });
  const logForm = useForm<LogForm>({ resolver: zodResolver(logSchema), defaultValues: { type: "in", quantity: 0, notes: "" } });

  const createMutation = useMutation({
    mutationFn: (data: MaterialForm) => apiRequest("POST", "/api/materials", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/materials'] }); setAddOpen(false); matForm.reset(); toast({ title: "Bahan baku ditambahkan" }); },
    onError: () => toast({ title: "Gagal menyimpan", variant: "destructive" }),
  });
  const logMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: LogForm }) => apiRequest("POST", `/api/materials/${id}/logs`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/materials'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inventory-logs'] });
      setLogMaterial(null);
      logForm.reset({ type: "in", quantity: 0, notes: "" });
      toast({ title: "Stok berhasil diperbarui" });
    },
    onError: () => toast({ title: "Gagal memperbarui stok", variant: "destructive" }),
  });

  const lowStock = materials.filter(m => Number(m.stock) <= Number(m.minStock));
  const units = useMemo(() => [...new Set(materials.map(m => m.unit))], [materials]);

  const setStockFilter = (k: keyof typeof DEFAULT_STOCK_FILTERS, v: string) => setStockFilters(f => ({ ...f, [k]: v }));
  const setLogFilter = (k: keyof typeof DEFAULT_LOG_FILTERS, v: string) => setLogFilters(f => ({ ...f, [k]: v }));
  const stockActiveCount = Object.entries(stockFilters).filter(([, v]) => v && v !== "all").length;
  const logActiveCount = Object.entries(logFilters).filter(([, v]) => v && v !== "all" && v !== "").length;

  const filteredMaterials = useMemo(() => {
    return materials.filter(m => {
      const q = stockFilters.search.toLowerCase();
      if (q && !m.name.toLowerCase().includes(q)) return false;
      if (stockFilters.unit !== "all" && m.unit !== stockFilters.unit) return false;
      if (stockFilters.stockStatus === "low" && Number(m.stock) > Number(m.minStock)) return false;
      if (stockFilters.stockStatus === "ok" && Number(m.stock) <= Number(m.minStock)) return false;
      if (stockFilters.minPrice && m.pricePerUnit < Number(stockFilters.minPrice)) return false;
      if (stockFilters.maxPrice && m.pricePerUnit > Number(stockFilters.maxPrice)) return false;
      return true;
    });
  }, [materials, stockFilters]);

  const filteredLogs = useMemo(() => {
    return logs.filter((row: any) => {
      const q = logFilters.search.toLowerCase();
      if (q && !row.material.name.toLowerCase().includes(q)) return false;
      if (logFilters.logType !== "all" && row.log.type !== logFilters.logType) return false;
      if (logFilters.dateFrom && new Date(row.log.createdAt) < new Date(logFilters.dateFrom)) return false;
      if (logFilters.dateTo && new Date(row.log.createdAt) > new Date(logFilters.dateTo + "T23:59:59")) return false;
      return true;
    });
  }, [logs, logFilters]);

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Bahan Baku</h1>
            <p className="text-sm text-gray-500 mt-1">{materials.length} jenis bahan terdaftar</p>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-material" className="gap-2"><Plus size={16} />Tambah Bahan</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Tambah Bahan Baku</DialogTitle></DialogHeader>
              <Form {...matForm}>
                <form onSubmit={matForm.handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
                  <FormField control={matForm.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>Nama Bahan *</FormLabel><FormControl><Input data-testid="input-material-name" placeholder="Kain Katun, Benang, dll" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={matForm.control} name="unit" render={({ field }) => (
                      <FormItem><FormLabel>Satuan *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger data-testid="select-material-unit"><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="meter">Meter</SelectItem>
                            <SelectItem value="kg">Kilogram</SelectItem>
                            <SelectItem value="pcs">Pcs</SelectItem>
                            <SelectItem value="lusin">Lusin</SelectItem>
                            <SelectItem value="roll">Roll</SelectItem>
                            <SelectItem value="liter">Liter</SelectItem>
                          </SelectContent>
                        </Select><FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={matForm.control} name="pricePerUnit" render={({ field }) => (
                      <FormItem><FormLabel>Harga/Satuan (Rp)</FormLabel><FormControl><Input data-testid="input-material-price" type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={matForm.control} name="stock" render={({ field }) => (
                      <FormItem><FormLabel>Stok Awal</FormLabel><FormControl><Input data-testid="input-material-stock" type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={matForm.control} name="minStock" render={({ field }) => (
                      <FormItem><FormLabel>Stok Minimum</FormLabel><FormControl><Input data-testid="input-material-min-stock" type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={createMutation.isPending} data-testid="btn-save-material">Simpan</Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {lowStock.length > 0 && (
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-orange-600" />
                <span className="font-semibold text-orange-800 text-sm">{lowStock.length} bahan perlu restok segera!</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {lowStock.map(m => (
                  <Badge key={m.id} className="bg-orange-100 text-orange-800 border border-orange-200">
                    {m.name}: {Number(m.stock).toLocaleString('id-ID')} {m.unit}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="stok">
          <TabsList>
            <TabsTrigger value="stok">Daftar Stok</TabsTrigger>
            <TabsTrigger value="log">Log Mutasi</TabsTrigger>
          </TabsList>

          <TabsContent value="stok" className="mt-4 space-y-3">
            {/* Stock Filters */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input className="pl-9" placeholder="Cari nama bahan baku..." value={stockFilters.search}
                  onChange={e => setStockFilter("search", e.target.value)} data-testid="input-search-material" />
              </div>
              <AdvancedFilter activeCount={stockActiveCount} onReset={() => setStockFilters(DEFAULT_STOCK_FILTERS)} resultCount={filteredMaterials.length}>
                <FilterField label="Satuan">
                  <Select value={stockFilters.unit} onValueChange={v => setStockFilter("unit", v)}>
                    <SelectTrigger className="h-9 text-sm" data-testid="filter-material-unit"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Satuan</SelectItem>
                      {units.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label="Status Stok">
                  <Select value={stockFilters.stockStatus} onValueChange={v => setStockFilter("stockStatus", v)}>
                    <SelectTrigger className="h-9 text-sm" data-testid="filter-stock-status"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Status</SelectItem>
                      <SelectItem value="low">Perlu Restok</SelectItem>
                      <SelectItem value="ok">Stok Aman</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label="Harga Min (Rp)">
                  <Input type="number" className="h-9 text-sm" placeholder="0" value={stockFilters.minPrice}
                    onChange={e => setStockFilter("minPrice", e.target.value)} data-testid="filter-min-price" />
                </FilterField>
                <FilterField label="Harga Max (Rp)">
                  <Input type="number" className="h-9 text-sm" placeholder="∞" value={stockFilters.maxPrice}
                    onChange={e => setStockFilter("maxPrice", e.target.value)} data-testid="filter-max-price" />
                </FilterField>
              </AdvancedFilter>
            </div>

            <Card className="shadow-sm border-0">
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="p-6 text-center text-gray-400">Memuat data...</div>
                ) : filteredMaterials.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <Warehouse className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">{materials.length === 0 ? "Belum ada bahan baku" : "Tidak ada yang cocok dengan filter"}</p>
                    {materials.length > 0 && <Button variant="link" onClick={() => setStockFilters(DEFAULT_STOCK_FILTERS)} className="text-sm mt-1">Reset filter</Button>}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b bg-gray-50">
                        <tr>
                          <th className="text-left p-4 font-semibold text-gray-600">Nama Bahan</th>
                          <th className="text-left p-4 font-semibold text-gray-600">Satuan</th>
                          <th className="text-right p-4 font-semibold text-gray-600">Stok Saat Ini</th>
                          <th className="text-right p-4 font-semibold text-gray-600">Min. Stok</th>
                          <th className="text-right p-4 font-semibold text-gray-600">Harga/Satuan</th>
                          <th className="text-center p-4 font-semibold text-gray-600">Status</th>
                          <th className="p-4"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredMaterials.map((m) => {
                          const isLow = Number(m.stock) <= Number(m.minStock);
                          return (
                            <tr key={m.id} className="hover:bg-gray-50" data-testid={`row-material-${m.id}`}>
                              <td className="p-4 font-medium text-gray-900">{m.name}</td>
                              <td className="p-4 text-gray-600">{m.unit}</td>
                              <td className={`p-4 text-right font-bold ${isLow ? 'text-orange-600' : 'text-gray-900'}`}>{Number(m.stock).toLocaleString('id-ID')}</td>
                              <td className="p-4 text-right text-gray-500">{Number(m.minStock).toLocaleString('id-ID')}</td>
                              <td className="p-4 text-right text-gray-700">{formatIDR(m.pricePerUnit)}</td>
                              <td className="p-4 text-center">
                                {isLow
                                  ? <Badge className="bg-orange-100 text-orange-800 border-0">Perlu Restok</Badge>
                                  : <Badge className="bg-green-100 text-green-800 border-0">Aman</Badge>}
                              </td>
                              <td className="p-4">
                                <Button variant="outline" size="sm" className="gap-1 text-xs"
                                  onClick={() => { setLogMaterial(m); logForm.reset({ type: "in", quantity: 0, notes: "" }); }}
                                  data-testid={`btn-stock-log-${m.id}`}>
                                  <RefreshCw size={12} />Update Stok
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="log" className="mt-4 space-y-3">
            {/* Log Filters */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input className="pl-9" placeholder="Cari nama bahan..." value={logFilters.search}
                  onChange={e => setLogFilter("search", e.target.value)} data-testid="input-search-log" />
              </div>
              <AdvancedFilter activeCount={logActiveCount} onReset={() => setLogFilters(DEFAULT_LOG_FILTERS)} resultCount={filteredLogs.length}>
                <FilterField label="Jenis Mutasi">
                  <Select value={logFilters.logType} onValueChange={v => setLogFilter("logType", v)}>
                    <SelectTrigger className="h-9 text-sm" data-testid="filter-log-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Jenis</SelectItem>
                      <SelectItem value="in">Masuk</SelectItem>
                      <SelectItem value="out">Keluar</SelectItem>
                      <SelectItem value="adjustment">Penyesuaian</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label="Dari Tanggal">
                  <Input type="date" className="h-9 text-sm" value={logFilters.dateFrom}
                    onChange={e => setLogFilter("dateFrom", e.target.value)} data-testid="filter-log-date-from" />
                </FilterField>
                <FilterField label="Sampai Tanggal">
                  <Input type="date" className="h-9 text-sm" value={logFilters.dateTo}
                    onChange={e => setLogFilter("dateTo", e.target.value)} data-testid="filter-log-date-to" />
                </FilterField>
              </AdvancedFilter>
            </div>

            <Card className="shadow-sm border-0">
              <CardContent className="p-0">
                {filteredLogs.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <p>{logs.length === 0 ? "Belum ada mutasi stok" : "Tidak ada log yang cocok dengan filter"}</p>
                    {logs.length > 0 && <Button variant="link" onClick={() => setLogFilters(DEFAULT_LOG_FILTERS)} className="text-sm mt-1">Reset filter</Button>}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b bg-gray-50">
                        <tr>
                          <th className="text-left p-4 font-semibold text-gray-600">Tanggal</th>
                          <th className="text-left p-4 font-semibold text-gray-600">Bahan</th>
                          <th className="text-center p-4 font-semibold text-gray-600">Jenis</th>
                          <th className="text-right p-4 font-semibold text-gray-600">Jumlah</th>
                          <th className="text-left p-4 font-semibold text-gray-600">Keterangan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredLogs.map((row: any) => (
                          <tr key={row.log.id} className="hover:bg-gray-50">
                            <td className="p-4 text-gray-500">{formatDateTime(row.log.createdAt)}</td>
                            <td className="p-4 font-medium text-gray-900">{row.material.name}</td>
                            <td className="p-4 text-center">
                              {row.log.type === 'in'
                                ? <Badge className="bg-green-100 text-green-800 border-0 gap-1"><ArrowUp size={10} />Masuk</Badge>
                                : row.log.type === 'out'
                                  ? <Badge className="bg-red-100 text-red-800 border-0 gap-1"><ArrowDown size={10} />Keluar</Badge>
                                  : <Badge className="bg-blue-100 text-blue-800 border-0">Adj</Badge>}
                            </td>
                            <td className={`p-4 text-right font-bold ${row.log.type === 'in' ? 'text-green-600' : row.log.type === 'out' ? 'text-red-600' : 'text-blue-600'}`}>
                              {row.log.type === 'out' ? '-' : '+'}{Number(row.log.quantity).toLocaleString('id-ID')} {row.material.unit}
                            </td>
                            <td className="p-4 text-gray-500">{row.log.notes ?? '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Update Stock Dialog */}
        <Dialog open={!!logMaterial} onOpenChange={(open) => !open && setLogMaterial(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Update Stok: {logMaterial?.name}</DialogTitle></DialogHeader>
            <Form {...logForm}>
              <form onSubmit={logForm.handleSubmit(d => logMutation.mutate({ id: logMaterial!.id, data: d }))} className="space-y-4">
                <FormField control={logForm.control} name="type" render={({ field }) => (
                  <FormItem><FormLabel>Jenis Mutasi</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger data-testid="select-log-type"><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="in">Masuk (Pembelian)</SelectItem>
                        <SelectItem value="out">Keluar (Pemakaian)</SelectItem>
                        <SelectItem value="adjustment">Penyesuaian</SelectItem>
                      </SelectContent>
                    </Select><FormMessage />
                  </FormItem>
                )} />
                <FormField control={logForm.control} name="quantity" render={({ field }) => (
                  <FormItem><FormLabel>Jumlah ({logMaterial?.unit})</FormLabel><FormControl><Input data-testid="input-log-quantity" type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={logForm.control} name="notes" render={({ field }) => (
                  <FormItem><FormLabel>Keterangan</FormLabel><FormControl><Input data-testid="input-log-notes" placeholder="Opsional" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setLogMaterial(null)}>Batal</Button>
                  <Button type="submit" disabled={logMutation.isPending} data-testid="btn-save-log">Simpan</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
