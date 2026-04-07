import { Layout } from "@/components/Layout";
import { usePayments, useCreatePayment } from "@/hooks/use-payments";
import { useWorkers } from "@/hooks/use-workers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Plus, Banknote } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertPaymentSchema } from "@shared/routes";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";

const paymentFormSchema = insertPaymentSchema.extend({
  workerId: z.coerce.number().min(1, "Pilih penjahit"),
  amount: z.coerce.number().min(1000, "Minimal pembayaran Rp 1.000"),
});

export default function Payments() {
  const [filterWorker, setFilterWorker] = useState<string>("all");
  const { data: payments, isLoading } = usePayments({ workerId: filterWorker === "all" ? undefined : filterWorker });
  const { data: workers } = useWorkers();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight font-display">Pembayaran</h2>
            <p className="text-muted-foreground mt-1">
              Riwayat dan pencatatan pembayaran gaji penjahit.
            </p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)} className="shadow-lg shadow-primary/20">
            <Plus className="mr-2 h-4 w-4" /> Catat Pembayaran
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white/50 backdrop-blur-sm">
          <CardHeader className="pb-3">
             <div className="w-full sm:w-64">
              <Select value={filterWorker} onValueChange={setFilterWorker}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Filter Penjahit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Penjahit</SelectItem>
                  {workers?.map(w => (
                    <SelectItem key={w.id} value={String(w.id)}>{w.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                 {[1,2,3].map(i => <div key={i} className="h-12 bg-muted rounded animate-pulse" />)}
              </div>
            ) : (
              <div className="rounded-xl border bg-white overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Penerima</TableHead>
                      <TableHead>Keterangan</TableHead>
                      <TableHead className="text-right">Jumlah</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                          Belum ada riwayat pembayaran.
                        </TableCell>
                      </TableRow>
                    ) : (
                      payments?.map((payment) => (
                        <TableRow key={payment.id} className="hover:bg-muted/30 transition-colors">
                          <TableCell className="text-muted-foreground text-sm">
                            {format(new Date(payment.paymentDate), 'dd MMM yyyy, HH:mm', { locale: idLocale })}
                          </TableCell>
                          <TableCell className="font-medium">
                            {payment.worker?.name}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate">
                            {payment.notes || "-"}
                          </TableCell>
                          <TableCell className="text-right font-medium text-green-600">
                             Rp {payment.amount.toLocaleString('id-ID')}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <CreatePaymentDialog 
          open={isDialogOpen} 
          onOpenChange={setIsDialogOpen}
          workers={workers || []}
        />
      </div>
    </Layout>
  );
}

function CreatePaymentDialog({ open, onOpenChange, workers }: any) {
  const createMutation = useCreatePayment();
  
  const form = useForm({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      workerId: 0,
      amount: 0,
      notes: "",
    },
  });

  const onSubmit = (data: any) => {
    createMutation.mutate(data, {
      onSuccess: () => {
        form.reset();
        onOpenChange(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Catat Pembayaran Baru</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="workerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Penerima</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={String(field.value)}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih penjahit..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {workers.map((w: any) => (
                        <SelectItem key={w.id} value={String(w.id)}>{w.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Jumlah Pembayaran (Rp)</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-muted-foreground">Rp</span>
                      <Input type="number" className="pl-9" placeholder="0" {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Keterangan (Opsional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Contoh: Pembayaran borongan minggu ke-2..." 
                      className="resize-none" 
                      {...field} 
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Menyimpan..." : "Simpan Pembayaran"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
