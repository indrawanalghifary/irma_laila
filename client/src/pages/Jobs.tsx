import { Layout } from "@/components/Layout";
import { useJobs, useCreateJob, useUpdateJob, useDeleteJob } from "@/hooks/use-jobs";
import { useWorkers } from "@/hooks/use-workers";
import { useProducts } from "@/hooks/use-products";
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
import { Plus, Search, MoreHorizontal, CheckCircle2, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertJobSchema } from "@shared/routes";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { StatusBadge } from "@/components/StatusBadge";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";

const createJobFormSchema = insertJobSchema.extend({
  workerId: z.coerce.number().min(1, "Pilih penjahit"),
  productId: z.coerce.number().min(1, "Pilih produk"),
  quantity: z.coerce.number().min(1, "Jumlah harus diisi"),
});

export default function Jobs() {
  const [filterWorker, setFilterWorker] = useState<string>("");
  const { data: jobs, isLoading } = useJobs({ workerId: filterWorker === "all" ? undefined : filterWorker });
  const { data: workers } = useWorkers();
  const { data: products } = useProducts();
  const deleteJob = useDeleteJob();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [updateJob, setUpdateJob] = useState<any>(null);

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight font-display">Borongan</h2>
            <p className="text-muted-foreground mt-1">
              Kelola penugasan kerja dan pantau progres produksi.
            </p>
          </div>
          <Button onClick={() => setIsCreateOpen(true)} className="shadow-lg shadow-primary/20">
            <Plus className="mr-2 h-4 w-4" /> Beri Pekerjaan
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white/50 backdrop-blur-sm">
          <CardHeader className="pb-3 flex flex-row items-center gap-4">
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
                      <TableHead>Penjahit</TableHead>
                      <TableHead>Produk</TableHead>
                      <TableHead>Target</TableHead>
                      <TableHead>Progres</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {jobs?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                          Belum ada data pekerjaan.
                        </TableCell>
                      </TableRow>
                    ) : (
                      jobs?.map((job) => (
                        <TableRow key={job.id} className="hover:bg-muted/30 transition-colors">
                          <TableCell className="text-muted-foreground text-sm">
                            {format(new Date(job.assignedDate), 'dd MMM yyyy', { locale: idLocale })}
                          </TableCell>
                          <TableCell className="font-medium">{job.worker?.name}</TableCell>
                          <TableCell>{job.product?.name}</TableCell>
                          <TableCell>{job.quantity} pcs</TableCell>
                          <TableCell>
                            <span className="font-mono font-medium text-foreground">{job.completedQuantity}</span>
                            <span className="text-muted-foreground"> / {job.quantity}</span>
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={job.status} />
                          </TableCell>
                          <TableCell className="text-right">
                             <div className="flex justify-end gap-2">
                               {job.status !== 'completed' && (
                                 <Button 
                                   variant="outline" 
                                   size="sm"
                                   className="h-8 px-2 text-green-600 border-green-200 hover:bg-green-50"
                                   onClick={() => setUpdateJob(job)}
                                 >
                                   <CheckCircle2 className="w-4 h-4 mr-1" /> Update
                                 </Button>
                               )}
                               <Button 
                                 variant="ghost" 
                                 size="icon"
                                 className="h-8 w-8 text-muted-foreground hover:text-red-600"
                                 onClick={() => {
                                   if(confirm("Hapus pekerjaan ini?")) deleteJob.mutate(job.id);
                                 }}
                               >
                                 <Trash2 className="w-4 h-4" />
                               </Button>
                             </div>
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

        <CreateJobDialog 
          open={isCreateOpen} 
          onOpenChange={setIsCreateOpen} 
          workers={workers || []}
          products={products || []}
        />

        <UpdateJobDialog 
          job={updateJob}
          open={!!updateJob}
          onOpenChange={(open) => !open && setUpdateJob(null)}
        />
      </div>
    </Layout>
  );
}

function CreateJobDialog({ open, onOpenChange, workers, products }: any) {
  const createMutation = useCreateJob();
  
  const form = useForm({
    resolver: zodResolver(createJobFormSchema),
    defaultValues: {
      workerId: 0,
      productId: 0,
      quantity: 0,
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
          <DialogTitle>Beri Pekerjaan Baru</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="workerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pilih Penjahit</FormLabel>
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
              name="productId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pilih Produk</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={String(field.value)}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih produk..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {products.map((p: any) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.name} (Rp {p.pieceRate})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Jumlah Target (Pcs)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="0" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function UpdateJobDialog({ job, open, onOpenChange }: any) {
  const updateMutation = useUpdateJob();
  
  const form = useForm({
    defaultValues: {
      completedQuantity: 0,
      isCompleted: false,
    },
    values: job ? {
      completedQuantity: job.completedQuantity,
      isCompleted: job.status === 'completed'
    } : undefined
  });

  const onSubmit = (data: any) => {
    if (!job) return;
    
    // Logic: if marked as completed, force quantity to target (optional logic)
    // Here we just update the progress
    const updates = {
      completedQuantity: Number(data.completedQuantity),
      status: data.isCompleted ? 'completed' : (Number(data.completedQuantity) > 0 ? 'in_progress' : 'pending'),
      completedDate: data.isCompleted ? new Date() : null
    };

    updateMutation.mutate({ id: job.id, ...updates }, {
      onSuccess: () => onOpenChange(false)
    });
  };

  if (!job) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Progres Borongan</DialogTitle>
        </DialogHeader>
        <div className="mb-4 p-4 bg-muted/50 rounded-lg text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Penjahit:</span>
            <span className="font-medium">{job.worker?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Produk:</span>
            <span className="font-medium">{job.product?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Target:</span>
            <span className="font-medium">{job.quantity} pcs</span>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="completedQuantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Jumlah Selesai</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      max={job.quantity}
                      {...field} 
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Sisa: {job.quantity - (Number(field.value) || 0)} pcs
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="isCompleted"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <input 
                      type="checkbox"
                      checked={field.value}
                      onChange={field.onChange}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Tandai Selesai
                    </FormLabel>
                    <p className="text-sm text-muted-foreground">
                      Pekerjaan ini sudah tuntas 100%.
                    </p>
                  </div>
                </FormItem>
              )}
            />

            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Menyimpan..." : "Update Progres"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
