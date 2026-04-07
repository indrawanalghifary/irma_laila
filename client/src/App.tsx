import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Dashboard from "@/pages/Dashboard";
import Pelanggan from "@/pages/Pelanggan";
import BahanBaku from "@/pages/BahanBaku";
import Produk from "@/pages/Produk";
import Pesanan from "@/pages/Pesanan";
import Produksi from "@/pages/Produksi";
import Pekerja from "@/pages/Pekerja";
import Penggajian from "@/pages/Penggajian";
import Laporan from "@/pages/Laporan";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/pelanggan" component={Pelanggan} />
      <Route path="/bahan-baku" component={BahanBaku} />
      <Route path="/produk" component={Produk} />
      <Route path="/pesanan" component={Pesanan} />
      <Route path="/produksi" component={Produksi} />
      <Route path="/pekerja" component={Pekerja} />
      <Route path="/penggajian" component={Penggajian} />
      <Route path="/laporan" component={Laporan} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
