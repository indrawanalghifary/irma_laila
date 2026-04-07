import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const getStyles = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
      case 'selesai':
        return "bg-green-100 text-green-700 border-green-200";
      case 'in_progress':
      case 'dikerjakan':
        return "bg-blue-100 text-blue-700 border-blue-200";
      case 'pending':
      case 'menunggu':
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getLabel = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'Selesai';
      case 'in_progress': return 'Dikerjakan';
      case 'pending': return 'Menunggu';
      default: return status;
    }
  };

  return (
    <span className={cn(
      "px-2.5 py-0.5 rounded-full text-xs font-semibold border",
      getStyles(status)
    )}>
      {getLabel(status)}
    </span>
  );
}
