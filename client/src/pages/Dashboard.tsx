import { Layout } from "@/components/Layout";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatIDR, formatDate, STATUS_LABELS, STATUS_COLORS } from "@/lib/format";
import {
  ShoppingCart, Factory, AlertTriangle, Users,
  TrendingUp, Wallet, CheckCircle, Clock
} from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<any>({ queryKey: ['/api/dashboard/stats'] });

  const statCards = stats ? [
    { label: "Total Pesanan", value: stats.totalOrders, icon: ShoppingCart, color: "text-blue-600", bg: "bg-blue-50", sub: `${stats.pendingOrders} menunggu` },
    { label: "Tugas Produksi Aktif", value: stats.activeTasks, icon: Factory, color: "text-indigo-600", bg: "bg-indigo-50", sub: "sedang berjalan" },
    { label: "Pekerja Aktif", value: stats.totalWorkers, icon: Users, color: "text-green-600", bg: "bg-green-50", sub: "terdaftar" },
    { label: "Stok Menipis", value: stats.lowStockMaterials, icon: AlertTriangle, color: "text-orange-600", bg: "bg-orange-50", sub: "bahan baku" },
    { label: "Pesanan Selesai", value: stats.completedOrders, icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50", sub: "total selesai" },
    { label: "Total Pendapatan", value: formatIDR(stats.totalRevenue), icon: TrendingUp, color: "text-blue-700", bg: "bg-blue-50", sub: "dari pesanan selesai", isText: true },
    { label: "Total Upah Dibayar", value: formatIDR(stats.totalWages), icon: Wallet, color: "text-purple-600", bg: "bg-purple-50", sub: "gaji pekerja", isText: true },
    { label: "Pesanan Menunggu", value: stats.pendingOrders, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-50", sub: "perlu diproses" },
  ] : [];

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Ringkasan operasional IrmaLaila hari ini</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <Card key={i}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>
            ))
          ) : (
            statCards.map((s, i) => {
              const Icon = s.icon;
              return (
                <Card key={i} className="border-0 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 font-medium truncate">{s.label}</p>
                        <p className={`${s.isText ? 'text-lg' : 'text-2xl'} font-bold mt-1 text-gray-900 truncate`} data-testid={`stat-${i}`}>
                          {s.value}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{s.sub}</p>
                      </div>
                      <div className={`w-9 h-9 ${s.bg} rounded-lg flex items-center justify-center flex-shrink-0 ml-2`}>
                        <Icon className={`w-4 h-4 ${s.color}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Orders */}
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Pesanan Terbaru</CardTitle>
                <Link href="/pesanan">
                  <span className="text-xs text-blue-600 hover:underline cursor-pointer">Lihat semua →</span>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {isLoading ? (
                <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
              ) : stats?.recentOrders?.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Belum ada pesanan</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {stats?.recentOrders?.map((row: any) => (
                    <div key={row.order.id} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{row.order.orderNumber}</p>
                        <p className="text-xs text-gray-500 truncate">{row.customer.name}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        <p className="text-sm font-semibold text-gray-800 whitespace-nowrap">{formatIDR(row.order.totalPrice)}</p>
                        <Badge className={`text-xs ${STATUS_COLORS[row.order.status]} border-0`}>
                          {STATUS_LABELS[row.order.status]}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Low Stock Alert */}
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                  Stok Bahan Menipis
                </CardTitle>
                <Link href="/bahan-baku">
                  <span className="text-xs text-blue-600 hover:underline cursor-pointer">Kelola stok →</span>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {isLoading ? (
                <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
              ) : stats?.lowStockItems?.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-40 text-green-500" />
                  <p className="text-sm">Semua stok aman</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {stats?.lowStockItems?.map((mat: any) => (
                    <div key={mat.id} className="flex items-center justify-between p-2.5 bg-orange-50 rounded-lg border border-orange-100">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{mat.name}</p>
                        <p className="text-xs text-gray-500">Min. stok: {mat.minStock} {mat.unit}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-orange-600">{Number(mat.stock).toLocaleString('id-ID')}</p>
                        <p className="text-xs text-gray-500">{mat.unit} tersisa</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
