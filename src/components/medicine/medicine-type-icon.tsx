import { cn } from "@/lib/utils";
import {
  Pill,
  FlaskConical,
  Droplets,
  Syringe,
  Eye,
  HelpCircle,
} from "lucide-react";
import type { MedicineType } from "@prisma/client";

interface MedicineTypeIconProps {
  type: MedicineType;
  size?: "sm" | "md" | "lg";
  className?: string;
  showBackground?: boolean;
}

const typeConfig: Record<
  MedicineType,
  { icon: typeof Pill; label: string; color: string; bg: string }
> = {
  TABLET: {
    icon: Pill,
    label: "Tablet",
    color: "text-primary-600",
    bg: "bg-primary-50",
  },
  CAPSULE: {
    icon: FlaskConical,
    label: "Capsule",
    color: "text-secondary-600",
    bg: "bg-secondary-50",
  },
  SYRUP: {
    icon: FlaskConical,
    label: "Syrup",
    color: "text-warning-600",
    bg: "bg-warning-50",
  },
  INJECTION: {
    icon: Syringe,
    label: "Injection",
    color: "text-destructive-600",
    bg: "bg-destructive-50",
  },
  DROPS: {
    icon: Droplets,
    label: "Drops",
    color: "text-secondary-600",
    bg: "bg-secondary-50",
  },
  OTHER: {
    icon: HelpCircle,
    label: "Other",
    color: "text-slate-500",
    bg: "bg-slate-50",
  },
};

const sizeClasses = {
  sm: { container: "w-8 h-8", icon: "w-4 h-4" },
  md: { container: "w-10 h-10", icon: "w-5 h-5" },
  lg: { container: "w-14 h-14", icon: "w-7 h-7" },
};

export function MedicineTypeIcon({
  type,
  size = "md",
  className,
  showBackground = true,
}: MedicineTypeIconProps) {
  const config = typeConfig[type] || typeConfig.OTHER;
  const Icon = config.icon;
  const sizes = sizeClasses[size];

  if (!showBackground) {
    return <Icon className={cn(sizes.icon, config.color, className)} />;
  }

  return (
    <div
      className={cn(
        "rounded-xl flex items-center justify-center shrink-0",
        sizes.container,
        config.bg,
        className
      )}
    >
      <Icon className={cn(sizes.icon, config.color)} />
    </div>
  );
}

export function getMedicineTypeLabel(type: MedicineType): string {
  return typeConfig[type]?.label || "Other";
}

export function getMedicineTypeOptions() {
  return Object.entries(typeConfig).map(([value, config]) => ({
    value,
    label: config.label,
  }));
}
