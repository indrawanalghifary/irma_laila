import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, Users, Package, ShoppingCart, Factory,
  CreditCard, BarChart3, Warehouse, Scissors, Menu
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard, href: "/" },
  { name: "Pelanggan", icon: Users, href: "/pelanggan" },
  { name: "Bahan Baku", icon: Warehouse, href: "/bahan-baku" },
  { name: "Produk & BOM", icon: Package, href: "/produk" },
  { name: "Pesanan", icon: ShoppingCart, href: "/pesanan" },
  { name: "Produksi", icon: Factory, href: "/produksi" },
  { name: "Pekerja", icon: Scissors, href: "/pekerja" },
  { name: "Penggajian", icon: CreditCard, href: "/penggajian" },
  { name: "Laporan", icon: BarChart3, href: "/laporan" },
];

export function SidebarNav() {
  const [location] = useLocation();

  return (
    <div className="flex h-screen flex-col bg-gradient-to-b from-blue-900 to-blue-800 w-56 hidden md:flex sticky top-0 border-r border-blue-700/40">
      <div className="p-5 border-b border-blue-700/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
            <Scissors className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold font-display text-white leading-tight">IrmaLaila</h1>
            <p className="text-xs text-blue-300">Manajemen ERP</p>
          </div>
        </div>
      </div>

      <div className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <div
              data-testid={`nav-${item.href.replace('/', '') || 'dashboard'}`}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer",
                location === item.href
                  ? "bg-white/20 text-white shadow-sm"
                  : "text-blue-200 hover:bg-white/10 hover:text-white"
              )}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {item.name}
            </div>
          </Link>
        ))}
      </div>

      <div className="p-4 border-t border-blue-700/50">
        <div className="flex items-center gap-2.5 px-2">
          <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-xs">AD</div>
          <div>
            <span className="text-sm font-semibold text-white block leading-tight">Admin</span>
            <span className="text-xs text-blue-300">Manager Produksi</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MobileNav() {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden flex items-center justify-between p-4 border-b bg-white sticky top-0 z-50 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 bg-blue-800 rounded-lg flex items-center justify-center">
          <Scissors className="w-3.5 h-3.5 text-white" />
        </div>
        <h1 className="text-lg font-bold font-display text-blue-900">IrmaLaila</h1>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" data-testid="mobile-menu-btn">
            <Menu className="w-5 h-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0 bg-gradient-to-b from-blue-900 to-blue-800 border-0">
          <div className="p-5 border-b border-blue-700/50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                <Scissors className="w-4 h-4 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-white">IrmaLaila</h1>
                <p className="text-xs text-blue-300">Manajemen ERP</p>
              </div>
            </div>
          </div>
          <div className="py-4 px-2 space-y-0.5">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <div
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer",
                    location === item.href
                      ? "bg-white/20 text-white"
                      : "text-blue-200 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <item.icon className="w-4 h-4 flex-shrink-0" />
                  {item.name}
                </div>
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
