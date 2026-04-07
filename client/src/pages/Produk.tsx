import { Layout } from "@/components/Layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { formatIDR } from "@/lib/format";
import { Plus, Trash2, Package, GripVertical } from "lucide-react";
import type { Material } from "@shared/schema";

const stepSchema = z.object({ name: z.string().min(1, "Nama langkah wajib"), sequence: z.coerce.number().min(1), pieceRate: z.coerce.number().min(0) });
const bomSchema = z.object({ materialId: z.coerce.number(), quantityNeeded: z.coerce.number().min(0.001) });
const productSchema = z.object({
  name: z.string().min(1, "Nama produk wajib"),
  description: z.string().optional(),
  steps: z.array(stepSchema).min(1, "Minimal 1 langkah produksi"),
  materials: z.array(bomSchema).optional(),
});

type ProductForm = z.infer<typeof productSchema>;

export default function Produk() {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);

  const { data: products = [], isLoading } = useQuery<any[]>({ queryKey: ['/api/products'] });
  const { data: materials = [] } = useQuery<Material[]>({ queryKey: ['/api/materials'] });

  const form = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      description: "",
      steps: [{ name: "Potong", sequence: 1, pieceRate: 0 }, { name: "Jahit", sequence: 2, pieceRate: 0 }, { name: "Finishing", sequence: 3, pieceRate: 0 }],
      materials: [],
    },
  });

  const { fields: stepFields, append: addStep, remove: removeStep } = useFieldArray({ control: form.control, name: "steps" });
  const { fields: matFields, append: addMat, remove: removeMat } = useFieldArray({ control: form.control, name: "materials" });

  const createMutation = useMutation({
    mutationFn: (data: ProductForm) => apiRequest("POST", "/api/products", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      setAddOpen(false);
      form.reset();
      toast({ title: "Produk berhasil ditambahkan" });
    },
    onError: () => toast({ title: "Gagal menyimpan produk", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/products/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/products'] }); toast({ title: "Produk dihapus" }); },
  });

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Produk & BOM</h1>
            <p className="text-sm text-gray-500 mt-1">{products.length} produk terdaftar dengan Bill of Materials</p>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-product" className="gap-2"><Plus size={16} />Tambah Produk</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Tambah Produk Baru</DialogTitle></DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(d => createMutation.mutate(d))} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                      <FormItem><FormLabel>Nama Produk *</FormLabel><FormControl><Input data-testid="input-product-name" placeholder="Kaos Polo, Kemeja, dll" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="description" render={({ field }) => (
                      <FormItem><FormLabel>Deskripsi</FormLabel><FormControl><Input data-testid="input-product-desc" placeholder="Opsional" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>

                  {/* Steps */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <FormLabel className="text-base font-semibold">Langkah Produksi (SPK) *</FormLabel>
                      <Button type="button" variant="outline" size="sm" onClick={() => addStep({ name: "", sequence: stepFields.length + 1, pieceRate: 0 })} data-testid="btn-add-step">
                        <Plus size={12} className="mr-1" />Tambah
                      </Button>
                    </div>
                    <div className="space-y-2 border rounded-lg p-3 bg-gray-50">
                      {stepFields.map((field, i) => (
                        <div key={field.id} className="flex items-center gap-2 bg-white rounded-lg p-2 border">
                          <GripVertical size={14} className="text-gray-300 flex-shrink-0" />
                          <span className="text-xs text-gray-400 w-4 flex-shrink-0">{i + 1}</span>
                          <FormField control={form.control} name={`steps.${i}.name`} render={({ field }) => (
                            <FormItem className="flex-1 mb-0"><FormControl><Input placeholder="Nama langkah" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={form.control} name={`steps.${i}.pieceRate`} render={({ field }) => (
                            <FormItem className="w-32 mb-0">
                              <FormControl><Input type="number" placeholder="Tarif/pcs (Rp)" {...field} /></FormControl>
                            </FormItem>
                          )} />
                          <Button type="button" variant="ghost" size="icon" className="flex-shrink-0 text-red-400 hover:text-red-600" onClick={() => removeStep(i)}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* BOM */}
                  {materials.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <FormLabel className="text-base font-semibold">Bill of Materials (per unit)</FormLabel>
                        <Button type="button" variant="outline" size="sm" onClick={() => addMat({ materialId: 0, quantityNeeded: 0 })} data-testid="btn-add-bom">
                          <Plus size={12} className="mr-1" />Tambah
                        </Button>
                      </div>
                      <div className="space-y-2 border rounded-lg p-3 bg-gray-50">
                        {matFields.length === 0 && <p className="text-xs text-gray-400 text-center py-2">Belum ada material ditambahkan</p>}
                        {matFields.map((field, i) => (
                          <div key={field.id} className="flex items-center gap-2 bg-white rounded-lg p-2 border">
                            <FormField control={form.control} name={`materials.${i}.materialId`} render={({ field }) => (
                              <FormItem className="flex-1 mb-0">
                                <Select onValueChange={v => field.onChange(Number(v))} value={String(field.value || "")}>
                                  <FormControl><SelectTrigger><SelectValue placeholder="Pilih bahan" /></SelectTrigger></FormControl>
                                  <SelectContent>
                                    {materials.map(m => <SelectItem key={m.id} value={String(m.id)}>{m.name} ({m.unit})</SelectItem>)}
                                  </SelectContent>
                                </Select>
                              </FormItem>
                            )} />
                            <FormField control={form.control} name={`materials.${i}.quantityNeeded`} render={({ field }) => (
                              <FormItem className="w-28 mb-0"><FormControl><Input type="number" step="0.001" placeholder="Jumlah" {...field} /></FormControl></FormItem>
                            )} />
                            <Button type="button" variant="ghost" size="icon" className="flex-shrink-0 text-red-400" onClick={() => removeMat(i)}>
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Batal</Button>
                    <Button type="submit" disabled={createMutation.isPending} data-testid="btn-save-product">Simpan Produk</Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Products List */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Memuat data...</div>
        ) : products.length === 0 ? (
          <Card className="shadow-sm border-0">
            <CardContent className="text-center py-12 text-gray-400">
              <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">Belum ada produk</p>
              <p className="text-sm mt-1">Tambahkan produk beserta langkah produksinya</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {products.map((product: any) => {
              const totalRate = product.steps?.reduce((s: number, step: any) => s + step.pieceRate, 0) ?? 0;
              return (
                <Card key={product.id} className="shadow-sm border-0" data-testid={`card-product-${product.id}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{product.name}</CardTitle>
                        {product.description && <p className="text-sm text-gray-500 mt-0.5">{product.description}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-blue-50 text-blue-700 border-0">
                          Total: {formatIDR(totalRate)}/pcs
                        </Badge>
                        <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-600"
                          onClick={() => { if (confirm(`Hapus produk ${product.name}?`)) deleteMutation.mutate(product.id); }}
                          data-testid={`btn-delete-product-${product.id}`}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Accordion type="single" collapsible className="w-full">
                      <AccordionItem value="steps" className="border-0">
                        <AccordionTrigger className="text-sm font-medium py-2 hover:no-underline">
                          Langkah Produksi ({product.steps?.length ?? 0} tahap)
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-1">
                            {product.steps?.map((step: any, i: number) => (
                              <div key={step.id} className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded">
                                <span className="w-5 h-5 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">{i + 1}</span>
                                <span className="flex-1 font-medium">{step.name}</span>
                                <span className="text-gray-500">{formatIDR(step.pieceRate)}/pcs</span>
                              </div>
                            ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                      {product.materials?.length > 0 && (
                        <AccordionItem value="bom" className="border-0">
                          <AccordionTrigger className="text-sm font-medium py-2 hover:no-underline">
                            Bill of Materials ({product.materials.length} bahan)
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-1">
                              {product.materials.map((mat: any) => (
                                <div key={mat.id} className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded">
                                  <span className="font-medium">{mat.materialName}</span>
                                  <span className="text-gray-600">{Number(mat.quantityNeeded).toLocaleString('id-ID')} {mat.unit} per unit</span>
                                </div>
                              ))}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      )}
                    </Accordion>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
