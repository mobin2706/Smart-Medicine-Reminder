import { cn } from "@/lib/utils";
import {
  Pill,
  CheckCircle2,
  Clock,
  XCircle,
  TrendingUp,
  Users,
  AlertTriangle,
  BarChart3,
  type LucideIcon,
} from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color?: "primary" | "success" | "warning" | "destructive" | "muted" | "secondary";
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

const colorStyles = {
  primary: {
    bg: "bg-primary-50",
    icon: "text-primary-600",
    border: "border-primary-100",
  },
  success: {
    bg: "bg-success-50",
    icon: "text-success-600",
    border: "border-success-100",
  },
  warning: {
    bg: "bg-warning-50",
    icon: "text-warning-600",
    border: "border-warning-100",
  },
  destructive: {
    bg: "bg-destructive-50",
    icon: "text-destructive-600",
    border: "border-destructive-100",
  },
  muted: {
    bg: "bg-slate-50",
    icon: "text-slate-500",
    border: "border-slate-100",
  },
  secondary: {
    bg: "bg-secondary-50",
    icon: "text-secondary-600",
    border: "border-secondary-100",
  },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  color = "primary",
  trend,
  className,
}: StatCardProps) {
  const colors = colorStyles[color];

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-slate-200 p-5 card-hover",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 mb-1">{label}</p>
          <p className="text-3xl font-bold text-slate-900">{value}</p>
          {trend && (
            <div
              className={cn(
                "flex items-center gap-1 mt-2 text-xs font-medium",
                trend.isPositive ? "text-success-600" : "text-destructive-600"
              )}
            >
              <TrendingUp
                className={cn(
                  "w-3.5 h-3.5",
                  !trend.isPositive && "rotate-180"
                )}
              />
              <span>
                {trend.isPositive ? "+" : ""}
                {trend.value}%
              </span>
            </div>
          )}
        </div>
        <div
          className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center",
            colors.bg
          )}
        >
          <Icon className={cn("w-6 h-6", colors.icon)} />
        </div>
      </div>
    </div>
  );
}
