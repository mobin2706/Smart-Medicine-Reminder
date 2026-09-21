import { cn } from "@/lib/utils";
import { AlertCircle, AlertTriangle, Info, XCircle } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  message: string;
  variant?: "error" | "warning" | "info";
  action?: React.ReactNode;
  className?: string;
}

const variants = {
  error: {
    icon: XCircle,
    bg: "bg-destructive-50",
    border: "border-destructive-200",
    iconColor: "text-destructive-500",
    titleColor: "text-destructive-900",
    textColor: "text-destructive-700",
  },
  warning: {
    icon: AlertTriangle,
    bg: "bg-warning-50",
    border: "border-warning-200",
    iconColor: "text-warning-500",
    titleColor: "text-warning-900",
    textColor: "text-warning-700",
  },
  info: {
    icon: Info,
    bg: "bg-primary-50",
    border: "border-primary-200",
    iconColor: "text-primary-500",
    titleColor: "text-primary-900",
    textColor: "text-primary-700",
  },
};

export function ErrorState({
  title,
  message,
  variant = "error",
  action,
  className,
}: ErrorStateProps) {
  const config = variants[variant];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        "rounded-2xl border p-6",
        config.bg,
        config.border,
        className
      )}
    >
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          <Icon className={cn("w-6 h-6", config.iconColor)} />
        </div>
        <div className="flex-1">
          {title && (
            <h3 className={cn("text-base font-semibold mb-1", config.titleColor)}>
              {title}
            </h3>
          )}
          <p className={cn("text-sm", config.textColor)}>{message}</p>
          {action && <div className="mt-4">{action}</div>}
        </div>
      </div>
    </div>
  );
}
