"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Pill,
  CalendarDays,
  TrendingUp,
  Bell,
  Users,
  AlertTriangle,
  Megaphone,
  BarChart3,
  UserCircle,
} from "lucide-react";

interface MobileNavProps {
  role: string;
}

const patientMobileNav = [
  { label: "Home", href: "/patient/dashboard", icon: LayoutDashboard },
  { label: "Medicines", href: "/patient/medicines", icon: Pill },
  { label: "Schedule", href: "/patient/schedule", icon: CalendarDays },
  { label: "Progress", href: "/patient/progress", icon: TrendingUp },
  { label: "Profile", href: "/patient/profile", icon: UserCircle },
];

const caregiverMobileNav = [
  { label: "Home", href: "/caregiver/dashboard", icon: LayoutDashboard },
  { label: "Patients", href: "/caregiver/patients", icon: Users },
  { label: "Alerts", href: "/caregiver/alerts", icon: AlertTriangle },
  { label: "Notifications", href: "/caregiver/notifications", icon: Bell },
  { label: "Profile", href: "/caregiver/profile", icon: UserCircle },
];

const adminMobileNav = [
  { label: "Home", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Promos", href: "/admin/promotions", icon: Megaphone },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Profile", href: "/admin/profile", icon: UserCircle },
];

function getNavItems(role: string) {
  switch (role) {
    case "PATIENT":
      return patientMobileNav;
    case "CAREGIVER":
      return caregiverMobileNav;
    case "ADMIN":
      return adminMobileNav;
    default:
      return [];
  }
}

export function MobileNav({ role }: MobileNavProps) {
  const pathname = usePathname();
  const navItems = getNavItems(role);

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 safe-area-inset-bottom">
      <div className="flex items-center justify-around px-2 h-18">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-xl min-w-[56px] min-h-[48px] transition-all",
                isActive
                  ? "text-primary-600"
                  : "text-slate-400 hover:text-slate-600"
              )}
            >
              <Icon
                className={cn("w-5 h-5", isActive && "text-primary-600")}
              />
              <span
                className={cn(
                  "text-[10px] font-medium",
                  isActive ? "text-primary-600" : "text-slate-500"
                )}
              >
                {item.label}
              </span>
              {isActive && (
                <div className="absolute -top-0.5 w-8 h-0.5 rounded-full bg-primary-600" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
