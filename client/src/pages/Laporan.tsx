import { Layout } from "@/components/Layout";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatIDR, STATUS_LABELS, STATUS_COLORS } from "@/lib/format";
import { BarChart3, TrendingUp, Users, Package, AlertTriangle, CheckCircle } from "lucide-react";

export default function Laporan() {
  const { data: analytics, isLoading } = useQuery<any>({ queryKey: ['/api/analytics'] });
  const { data: dashboard } = useQuery<any>({ queryKey: ['/api/dashboard/stats'] });

  if (isLoading) {
    return (
      <Layout>
        <div className="space-y-5">
          <h1 className="text-2xl font-bold text-gray-900">Laporan & Analitik</h1>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-64" />)}
          </div>
        </div>
      </Layout>
    );
  }

  const tasksByStep = analytics?.tasksByStep ?? [];
  const ordersByStatus = analytics?.ordersByStatus ?? [];
  const workerPerformance = analytics?.workerPerformance ?? [];
  const productOrders = analytics?.productOrders ?? [];

  const totalCompleted = tasksByStep.reduce((s: number, t: any) => s + Number(t.totalCompleted ?? 0), 0);
  const totalReject = tasksByStep.reduce((s: number, t: any) => s + Number(t.totalReject ?? 0), 0);
  const rejectRate = totalCompleted + totalReject > 0 ? ((totalReject / (totalCompleted + totalReject)) * 100).toFixed(1) : '0';

  const maxStepQty = Math.max(...tasksByStep.map((t: any) => Number(t.totalCompleted ?? 0)), 1);
  const maxWorkerQty = Math.max(...workerPerformance.map((w: any) => Number(w.totalCompleted ?? 0)), 1);
  const maxProductQty = Math.max(...productOrders.map((p: any) => Number(p.totalQty ?? 0)), 1);

  return (
    <Layout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Laporan & Analitik</h1>
          <p className="text-sm text-gray-500 mt-1">Gambaran umum performa produksi dan bisnis</p>
        </div>

        {/* KPI Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-sm border-0">
            <CardContent className="p-4">
              <p className="text-xs text-gray-500 mb-1">Total Produksi</p>
              <p className="text-2xl font-bold text-gray-900" data-testid="kpi-total-completed">{totalCompleted.toLocaleString('id-ID')}</p>
              <p className="text-xs text-gray-400">pcs selesai</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-0">
            <CardContent className="p-4">
              <p className="text-xs text-gray-500 mb-1">Tingkat Reject</p>
              <p className={`text-2xl font-bold ${Number(rejectRate) > 5 ? 'text-red-600' : 'text-green-600'}`} data-testid="kpi-reject-rate">{rejectRate}%</p>
              <p className="text-xs text-gray-400">{totalReject.toLocaleString('id-ID')} pcs cacat</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-0">
            <CardContent className="p-4">
              <p className="text-xs text-gray-500 mb-1">Total Pendapatan</p>
              <p className="text-lg font-bold text-gray-900 truncate" data-testid="kpi-revenue">{formatIDR(dashboard?.totalRevenue ?? 0)}</p>
              <p className="text-xs text-gray-400">pesanan selesai</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-0">
            <CardContent className="p-4">
              <p className="text-xs text-gray-500 mb-1">Total Upah Dibayar</p>
              <p className="text-lg font-bold text-gray-900 truncate" data-testid="kpi-wages">{formatIDR(dashboard?.totalWages ?? 0)}</p>
              <p className="text-xs text-gray-400">biaya produksi</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Produksi per Langkah */}
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-600" />
                Produksi per Tahap
              </CardTitle>
            </CardHeader>
            <CardContent>
              {tasksByStep.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">Belum ada data produksi</div>
              ) : (
                <div className="space-y-3">
                  {tasksByStep.map((step: any, i: number) => {
                    const pct = Math.round((Number(step.totalCompleted ?? 0) / maxStepQty) * 100);
                    const rejectPct = step.totalCompleted > 0 ? Math.round((Number(step.totalReject ?? 0) / Number(step.totalCompleted)) * 100) : 0;
                    return (
                      <div key={i}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700">{step.stepName}</span>
                          <span className="text-gray-500">{Number(step.totalCompleted ?? 0).toLocaleString('id-ID')} pcs</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                            <div className="bg-blue-500 h-3 rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          {rejectPct > 0 && (
                            <span className="text-xs text-red-500 whitespace-nowrap">{rejectPct}% reject</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Performa Pekerja */}
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4 text-green-600" />
                Performa Pekerja
              </CardTitle>
            </CardHeader>
            <CardContent>
              {workerPerformance.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">Belum ada data pekerja</div>
              ) : (
                <div className="space-y-3">
                  {workerPerformance.map((w: any, i: number) => {
                    const pct = Math.round((Number(w.totalCompleted ?? 0) / maxWorkerQty) * 100);
                    return (
                      <div key={i}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700">{w.workerName}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-gray-500">{Number(w.totalCompleted ?? 0).toLocaleString('id-ID')} pcs</span>
                            {Number(w.totalReject ?? 0) > 0 && (
                              <span className="text-xs text-red-400">{Number(w.totalReject).toLocaleString('id-ID')} reject</span>
                            )}
                          </div>
                        </div>
                        <div className="bg-gray-100 rounded-full h-3 overflow-hidden">
                          <div className="bg-green-500 h-3 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Status Pesanan */}
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-600" />
                Status Pesanan
              </CardTitle>
            </CardHeader>
            <CardContent>
              {ordersByStatus.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">Belum ada pesanan</div>
              ) : (
                <div className="space-y-3">
                  {ordersByStatus.map((s: any, i: number) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Badge className={`${STATUS_COLORS[s.status]} border-0 text-xs`}>
                          {STATUS_LABELS[s.status] ?? s.status}
                        </Badge>
                        <span className="text-sm font-medium text-gray-700">{Number(s.count)} pesanan</span>
                      </div>
                      <span className="text-sm font-bold text-gray-900">{formatIDR(Number(s.total ?? 0))}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Produk Terlaris */}
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="w-4 h-4 text-orange-600" />
                Produk Terlaris
              </CardTitle>
            </CardHeader>
            <CardContent>
              {productOrders.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">Belum ada data produk</div>
              ) : (
                <div className="space-y-3">
                  {productOrders.slice(0, 6).map((p: any, i: number) => {
                    const pct = Math.round((Number(p.totalQty ?? 0) / maxProductQty) * 100);
                    return (
                      <div key={i}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700 flex items-center gap-1">
                            <span className="text-gray-400 text-xs">#{i + 1}</span> {p.productName}
                          </span>
                          <div className="text-right">
                            <span className="text-gray-600">{Number(p.totalQty ?? 0).toLocaleString('id-ID')} pcs</span>
                            <span className="text-xs text-gray-400 block">{formatIDR(Number(p.totalRevenue ?? 0))}</span>
                          </div>
                        </div>
                        <div className="bg-gray-100 rounded-full h-2.5 overflow-hidden">
                          <div className="bg-orange-400 h-2.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quality Control Summary */}
        <Card className="shadow-sm border-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              Kontrol Kualitas (QC) — Reject per Tahap
            </CardTitle>
          </CardHeader>
          <CardContent>
            {tasksByStep.filter((t: any) => Number(t.totalReject ?? 0) > 0).length === 0 ? (
              <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium text-green-800">Kualitas Baik!</p>
                  <p className="text-sm text-green-600">Tidak ada reject tercatat pada semua tahap produksi.</p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="text-left p-3 font-semibold text-gray-600">Tahap Produksi</th>
                      <th className="text-right p-3 font-semibold text-gray-600">Total Selesai</th>
                      <th className="text-right p-3 font-semibold text-gray-600">Total Reject</th>
                      <th className="text-right p-3 font-semibold text-gray-600">Tingkat Reject</th>
                      <th className="text-center p-3 font-semibold text-gray-600">Status QC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {tasksByStep.map((step: any, i: number) => {
                      const completed = Number(step.totalCompleted ?? 0);
                      const reject = Number(step.totalReject ?? 0);
                      const rate = completed + reject > 0 ? ((reject / (completed + reject)) * 100).toFixed(1) : '0';
                      const isGood = Number(rate) <= 3;
                      return (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="p-3 font-medium">{step.stepName}</td>
                          <td className="p-3 text-right">{completed.toLocaleString('id-ID')}</td>
                          <td className="p-3 text-right text-red-600">{reject.toLocaleString('id-ID')}</td>
                          <td className={`p-3 text-right font-bold ${isGood ? 'text-green-600' : 'text-red-600'}`}>{rate}%</td>
                          <td className="p-3 text-center">
                            <Badge className={`${isGood ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'} border-0 text-xs`}>
                              {isGood ? 'Baik' : 'Perlu Perhatian'}
                            </Badge>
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
      </div>
    </Layout>
  );
}
