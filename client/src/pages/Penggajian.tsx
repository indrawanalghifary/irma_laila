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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdvancedFilter, FilterField } from "@/components/AdvancedFilter";
import { useToast } from "@/hooks/use-toast";
import { formatIDR, formatDate } from "@/lib/format";
import { Plus, CreditCard, TrendingUp, Clock, CheckCircle, Search } from "lucide-react";
import type { Worker } from "@shared/schema";

const paymentSchema = z.object({
  workerId: z.coerce.number().min(1, "Pilih pekerja"),
  amount: z.coerce.number().min(1, "Jumlah harus > 0"),
  type: z.enum(["salary", "bonus", "advance"]),
  notes: z.string().optional(),
});
type PaymentForm = z.infer<typeof paymentSchema>;

const typeLabels: Record<string, string> = { salary: "Gaji", bonus: "Bonus", advance: "Kasbon" };
const typeColors: Record<string, string> = { salary: "bg-green-100 text-green-800", bonus: "bg-blue-100 text-blue-800", advance: "bg-orange-100 text-orange-800" };

const DEFAULT_REKAP_FILTERS = { search: "", specialty: "all", balanceStatus: "all" };
const DEFAULT_HISTORY_FILTERS = { search: "", payType: "all", dateFrom: "", dateTo: "", minAmount: "", maxAmount: "" };

export default function Penggajian() {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [rekapFilters, setRekapFilters] = useState(DEFAULT_REKAP_FILTERS);
  const [historyFilters, setHistoryFilters] = useState(DEFAULT_HISTORY_FILTERS);

  const { data: payroll = [], isLoading: payrollLoading } = useQuery<any[]>({ queryKey: ['/api/payroll/summary'] });
  const { data: payments = [], isLoading: paymentsLoading } = useQuery<any[]>({ queryKey: ['/api/payments'] });
  const { data: workers = [] } = useQuery<Worker[]>({ queryKey: ['/api/workers'] });

  const form = useForm<PaymentForm>({ resolver: zodResolver(paymentSchema), defaultValues: { workerId: 0, amount: 0, type: "salary", notes: "" } });

  const createMutation = useMutation({
    mutationFn: (data: PaymentForm) => apiRequest("POST", "/api/payments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/payments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/payroll/summary'] });
      setAddOpen(false);
      form.reset({ workerId: 0, amount: 0, type: "salary", notes: "" });
      toast({ title: "Pembayaran berhasil dicatat" });
    },
    onError: () => toast({ title: "Gagal menyimpan", variant: "destructive" }),
  });

  const totalEarned = payroll.reduce((s, p) => s + p.totalEarned, 0);
  const totalPaid = payroll.reduce((s, p) => s + p.totalPaid, 0);
  const totalBalance = payroll.reduce((s, p) => s + p.balance, 0);

  const specialties = useMemo(() => [...new Set(workers.map(w => w.specialty).filter(Boolean))], [workers]);

  const setRF = (k: keyof typeof DEFAULT_REKAP_FILTERS, v: string) => setRekapFilters(f => ({ ...f, [k]: v }));
  const setHF = (k: keyof typeof DEFAULT_HISTORY_FILTERS, v: string) => setHistoryFilters(f => ({ ...f, [k]: v }));
  const rekapActiveCount = Object.entries(rekapFilters).filter(([, v]) => v && v !== "all").length;
  const historyActiveCount = Object.entries(historyFilters).filter(([, v]) => v && v !== "all" && v !== "").length;

  const filteredPayroll = useMemo(() => {
    return payroll.filter((row: any) => {
      const q = rekapFilters.search.toLowerCase();
      if (q && !row.worker.name.toLowerCase().includes(q)) return false;
      if (rekapFilters.specialty !== "all" && row.worker.specialty !== rekapFilters.specialty) return false;
      if (rekapFilters.balanceStatus === "unpaid" && row.balance <= 0) return false;
      if (rekapFilters.balanceStatus === "paid" && row.balance > 0) return false;
      return true;
    });
  }, [payroll, rekapFilters]);

  const filteredPayments = useMemo(() => {
    return payments.filter((row: any) => {
      const q = historyFilters.search.toLowerCase();
      if (q && !row.worker.name.toLowerCase().includes(q)) return false;
      if (historyFilters.payType !== "all" && row.payment.type !== historyFilters.payType) return false;
      if (historyFilters.dateFrom && new Date(row.payment.paymentDate) < new Date(historyFilters.dateFrom)) return false;
      if (historyFilters.dateTo && new Date(row.payment.paymentDate) > new Date(historyFilters.dateTo + "T23:59:59")) return false;
      if (historyFilters.minAmount && row.payment.amount < Number(historyFilters.minAmount)) return false;
      if (historyFilters.maxAmount && row.payment.amount > Number(historyFilters.maxAmount)) return false;
      return true;
    });
  }, [payments, historyFilters]);

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Penggajian</h1>
            <p className="text-sm text-gray-500 mt-1">Kelola upah dan pembayaran pekerja</p>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-payment" className="gap-2"><Plus size={16} />Catat Pembayaran</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Catat Pembayaran Pekerja</DialogTitle></DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
                  <FormField control={form.control} name="workerId" render={({ field }) => (
                    <FormItem><FormLabel>Pekerja *</FormLabel>
                      <Select onValueChange={v => field.onChange(Number(v))} value={String(field.value || "")}>
                        <FormControl><SelectTrigger data-testid="select-payment-worker"><SelectValue placeholder="Pilih pekerja" /></SelectTrigger></FormControl>
                        <SelectContent>{workers.filter((w: any) => w.active).map(w => <SelectItem key={w.id} value={String(w.id)}>{w.name}</SelectItem>)}</SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="type" render={({ field }) => (
                      <FormItem><FormLabel>Jenis</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger data-testid="select-payment-type"><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="salary">Gaji / Upah</SelectItem>
                            <SelectItem value="bonus">Bonus</SelectItem>
                            <SelectItem value="advance">Kasbon</SelectItem>
                          </SelectContent>
                        </Select><FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="amount" render={({ field }) => (
                      <FormItem><FormLabel>Jumlah (Rp) *</FormLabel><FormControl><Input type="number" min="0" data-testid="input-payment-amount" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem><FormLabel>Keterangan</FormLabel><FormControl><Input placeholder="Opsional" data-testid="input-payment-notes" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Batal</Button>
                    <Button type="submit" disabled={createMutation.isPending} data-testid="btn-save-payment">Simpan</Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="shadow-sm border-0">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">Total Upah Dihitung</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{formatIDR(totalEarned)}</p>
                  <p className="text-xs text-gray-400 mt-0.5">berdasarkan borongan</p>
                </div>
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-0">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">Total Sudah Dibayar</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{formatIDR(totalPaid)}</p>
                  <p className="text-xs text-gray-400 mt-0.5">semua jenis pembayaran</p>
                </div>
                <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-0">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">Sisa Upah Belum Dibayar</p>
                  <p className={`text-xl font-bold mt-1 ${totalBalance > 0 ? 'text-orange-600' : 'text-gray-900'}`}>{formatIDR(Math.max(0, totalBalance))}</p>
                  <p className="text-xs text-gray-400 mt-0.5">total hutang upah</p>
                </div>
                <div className={`w-10 h-10 ${totalBalance > 0 ? 'bg-orange-50' : 'bg-gray-50'} rounded-lg flex items-center justify-center`}>
                  <Clock className={`w-5 h-5 ${totalBalance > 0 ? 'text-orange-600' : 'text-gray-400'}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="rekap">
          <TabsList>
            <TabsTrigger value="rekap">Rekap per Pekerja</TabsTrigger>
            <TabsTrigger value="history">Riwayat Pembayaran</TabsTrigger>
          </TabsList>

          <TabsContent value="rekap" className="mt-4 space-y-3">
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input className="pl-9" placeholder="Cari nama pekerja..." value={rekapFilters.search}
                  onChange={e => setRF("search", e.target.value)} data-testid="input-search-payroll" />
              </div>
              <AdvancedFilter activeCount={rekapActiveCount} onReset={() => setRekapFilters(DEFAULT_REKAP_FILTERS)} resultCount={filteredPayroll.length}>
                <FilterField label="Keahlian">
                  <Select value={rekapFilters.specialty} onValueChange={v => setRF("specialty", v)}>
                    <SelectTrigger className="h-9 text-sm" data-testid="filter-payroll-specialty"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Keahlian</SelectItem>
                      {specialties.map(s => <SelectItem key={s} value={s!}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label="Status Pembayaran">
                  <Select value={rekapFilters.balanceStatus} onValueChange={v => setRF("balanceStatus", v)}>
                    <SelectTrigger className="h-9 text-sm" data-testid="filter-payroll-balance"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua</SelectItem>
                      <SelectItem value="unpaid">Ada Sisa Upah</SelectItem>
                      <SelectItem value="paid">Sudah Lunas</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
              </AdvancedFilter>
            </div>

            <Card className="shadow-sm border-0">
              <CardContent className="p-0">
                {payrollLoading ? (
                  <div className="p-6 text-center text-gray-400">Memuat data...</div>
                ) : filteredPayroll.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <CreditCard className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p>{payroll.length === 0 ? "Belum ada data penggajian" : "Tidak ada yang cocok dengan filter"}</p>
                    {payroll.length > 0 && <Button variant="link" onClick={() => setRekapFilters(DEFAULT_REKAP_FILTERS)} className="text-sm mt-1">Reset filter</Button>}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b bg-gray-50">
                        <tr>
                          <th className="text-left p-4 font-semibold text-gray-600">Pekerja</th>
                          <th className="text-right p-4 font-semibold text-gray-600">Total Upah</th>
                          <th className="text-right p-4 font-semibold text-gray-600">Sudah Dibayar</th>
                          <th className="text-right p-4 font-semibold text-gray-600">Kasbon</th>
                          <th className="text-right p-4 font-semibold text-gray-600">Sisa</th>
                          <th className="text-center p-4 font-semibold text-gray-600">Tugas</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredPayroll.map((row: any) => (
                          <tr key={row.worker.id} className="hover:bg-gray-50" data-testid={`row-payroll-${row.worker.id}`}>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">{row.worker.name.charAt(0)}</div>
                                <div>
                                  <p className="font-medium text-gray-900">{row.worker.name}</p>
                                  {row.worker.specialty && <p className="text-xs text-gray-400">{row.worker.specialty}</p>}
                                </div>
                              </div>
                            </td>
                            <td className="p-4 text-right font-semibold text-gray-900">{formatIDR(row.totalEarned)}</td>
                            <td className="p-4 text-right text-green-600">{formatIDR(row.salaryPaid)}</td>
                            <td className="p-4 text-right text-orange-600">{formatIDR(row.advancePaid)}</td>
                            <td className={`p-4 text-right font-bold ${row.balance > 0 ? 'text-orange-600' : 'text-gray-400'}`}>{formatIDR(Math.max(0, row.balance))}</td>
                            <td className="p-4 text-center"><Badge className="bg-gray-100 text-gray-600 border-0">{row.taskCount} tugas</Badge></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history" className="mt-4 space-y-3">
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input className="pl-9" placeholder="Cari nama pekerja..." value={historyFilters.search}
                  onChange={e => setHF("search", e.target.value)} data-testid="input-search-payment-history" />
              </div>
              <AdvancedFilter activeCount={historyActiveCount} onReset={() => setHistoryFilters(DEFAULT_HISTORY_FILTERS)} resultCount={filteredPayments.length}>
                <FilterField label="Jenis Pembayaran">
                  <Select value={historyFilters.payType} onValueChange={v => setHF("payType", v)}>
                    <SelectTrigger className="h-9 text-sm" data-testid="filter-payment-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Jenis</SelectItem>
                      <SelectItem value="salary">Gaji / Upah</SelectItem>
                      <SelectItem value="bonus">Bonus</SelectItem>
                      <SelectItem value="advance">Kasbon</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label="Dari Tanggal">
                  <Input type="date" className="h-9 text-sm" value={historyFilters.dateFrom}
                    onChange={e => setHF("dateFrom", e.target.value)} data-testid="filter-payment-date-from" />
                </FilterField>
                <FilterField label="Sampai Tanggal">
                  <Input type="date" className="h-9 text-sm" value={historyFilters.dateTo}
                    onChange={e => setHF("dateTo", e.target.value)} data-testid="filter-payment-date-to" />
                </FilterField>
                <FilterField label="Jumlah Min (Rp)">
                  <Input type="number" className="h-9 text-sm" placeholder="0" value={historyFilters.minAmount}
                    onChange={e => setHF("minAmount", e.target.value)} data-testid="filter-payment-min" />
                </FilterField>
                <FilterField label="Jumlah Max (Rp)">
                  <Input type="number" className="h-9 text-sm" placeholder="∞" value={historyFilters.maxAmount}
                    onChange={e => setHF("maxAmount", e.target.value)} data-testid="filter-payment-max" />
                </FilterField>
              </AdvancedFilter>
            </div>

            <Card className="shadow-sm border-0">
              <CardContent className="p-0">
                {paymentsLoading ? (
                  <div className="p-6 text-center text-gray-400">Memuat data...</div>
                ) : filteredPayments.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <p>{payments.length === 0 ? "Belum ada riwayat pembayaran" : "Tidak ada yang cocok dengan filter"}</p>
                    {payments.length > 0 && <Button variant="link" onClick={() => setHistoryFilters(DEFAULT_HISTORY_FILTERS)} className="text-sm mt-1">Reset filter</Button>}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b bg-gray-50">
                        <tr>
                          <th className="text-left p-4 font-semibold text-gray-600">Tanggal</th>
                          <th className="text-left p-4 font-semibold text-gray-600">Pekerja</th>
                          <th className="text-center p-4 font-semibold text-gray-600">Jenis</th>
                          <th className="text-right p-4 font-semibold text-gray-600">Jumlah</th>
                          <th className="text-left p-4 font-semibold text-gray-600">Keterangan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredPayments.map((row: any) => (
                          <tr key={row.payment.id} className="hover:bg-gray-50" data-testid={`row-payment-${row.payment.id}`}>
                            <td className="p-4 text-gray-500">{formatDate(row.payment.paymentDate)}</td>
                            <td className="p-4 font-medium text-gray-900">{row.worker.name}</td>
                            <td className="p-4 text-center">
                              <Badge className={`${typeColors[row.payment.type]} border-0 text-xs`}>{typeLabels[row.payment.type]}</Badge>
                            </td>
                            <td className="p-4 text-right font-bold text-gray-900">{formatIDR(row.payment.amount)}</td>
                            <td className="p-4 text-gray-500">{row.payment.notes ?? '-'}</td>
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
      </div>
    </Layout>
  );
}
