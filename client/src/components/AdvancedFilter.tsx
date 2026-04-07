import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SlidersHorizontal, X, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdvancedFilterProps {
  children: ReactNode;
  activeCount: number;
  onReset: () => void;
  resultCount?: number;
}

export function AdvancedFilter({ children, activeCount, onReset, resultCount }: AdvancedFilterProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpen(o => !o)}
          data-testid="btn-toggle-filter"
          className={cn("gap-2", open && "border-blue-500 text-blue-600 bg-blue-50")}
        >
          <SlidersHorizontal size={14} />
          Filter Lanjutan
          {activeCount > 0 && (
            <Badge className="bg-blue-600 text-white text-xs ml-1 px-1.5 py-0 h-4">{activeCount}</Badge>
          )}
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </Button>

        {activeCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            data-testid="btn-reset-filter"
            className="gap-1 text-red-500 hover:text-red-700 hover:bg-red-50 text-xs"
          >
            <X size={12} />
            Reset Filter
          </Button>
        )}

        {resultCount !== undefined && (
          <span className="text-xs text-gray-400 ml-auto">
            {resultCount} hasil ditemukan
          </span>
        )}
      </div>

      {open && (
        <div className="border rounded-xl bg-gray-50/80 p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 animate-in slide-in-from-top-2 duration-200">
          {children}
        </div>
      )}
    </div>
  );
}

interface FilterFieldProps {
  label: string;
  children: ReactNode;
}

export function FilterField({ label, children }: FilterFieldProps) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</label>
      {children}
    </div>
  );
}
