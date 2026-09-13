"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Heart,
  LayoutDashboard,
  Pill,
  CalendarDays,
  History,
  TrendingUp,
  Bell,
  Bot,
  UserCircle,
  Users,
  AlertTriangle,
  ShieldCheck,
  BarChart3,
  Megaphone,
  Settings,
  LogOut,
} from "lucide-react";
import { signOut } from "next-auth/react";
import type { SessionUser } from "@/types";

interface SidebarProps {
  user: SessionUser;
}

const patientNav = [
  { label: "Dashboard", href: "/patient/dashboard", icon: LayoutDashboard },
  { label: "My Medicines", href: "/patient/medicines", icon: Pill },
  { label: "Schedule", href: "/patient/schedule", icon: CalendarDays },
  { label: "History", href: "/patient/history", icon: History },
  { label: "Progress", href: "/patient/progress", icon: TrendingUp },
  { label: "Notifications", href: "/patient/notifications", icon: Bell },
  { label: "Caregivers", href: "/patient/caregivers", icon: Users },
  { label: "AI Assistant", href: "/patient/assistant", icon: Bot },
];

const caregiverNav = [
  { label: "Dashboard", href: "/caregiver/dashboard", icon: LayoutDashboard },
  { label: "Patients", href: "/caregiver/patients", icon: Users },
  { label: "Alerts", href: "/caregiver/alerts", icon: AlertTriangle },
  { label: "Notifications", href: "/caregiver/notifications", icon: Bell },
];

const adminNav = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Medicines", href: "/admin/medicines", icon: Pill },
  { label: "Promotions", href: "/admin/promotions", icon: Megaphone },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

function getNavItems(role: string) {
  switch (role) {
    case "PATIENT":
      return patientNav;
    case "CAREGIVER":
      return caregiverNav;
    case "ADMIN":
      return adminNav;
    default:
      return [];
  }
}

function getRoleBadge(role: string) {
  switch (role) {
    case "PATIENT":
      return { label: "Patient", className: "bg-primary-100 text-primary-700" };
    case "CAREGIVER":
      return {
        label: "Caregiver",
        className: "bg-secondary-100 text-secondary-700",
      };
    case "ADMIN":
      return { label: "Admin", className: "bg-slate-200 text-slate-700" };
    default:
      return { label: role, className: "bg-slate-100 text-slate-600" };
  }
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const navItems = getNavItems(user.role);
  const roleBadge = getRoleBadge(user.role);

  return (
    <aside className="hidden lg:flex flex-col w-64 xl:w-72 h-screen bg-white border-r border-slate-200 fixed left-0 top-0 z-40">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-6 h-18 border-b border-slate-100">
        <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center">
          <Heart className="w-5 h-5 text-white" fill="currentColor" />
        </div>
        <div>
          <span className="text-xl font-bold text-slate-900 tracking-tight">
            MediCare
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                isActive
                  ? "bg-primary-50 text-primary-700 shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <Icon
                className={cn(
                  "w-5 h-5",
                  isActive ? "text-primary-600" : "text-slate-400"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-slate-100 p-4">
        <Link
          href={`/${user.role.toLowerCase()}/profile`}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-all"
        >
          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm">
            {user.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {user.name}
            </p>
            <span
              className={cn(
                "inline-block text-xs font-medium px-2 py-0.5 rounded-full mt-0.5",
                roleBadge.className
              )}
            >
              {roleBadge.label}
            </span>
          </div>
        </Link>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="mt-2 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-destructive-50 hover:text-destructive-600 transition-all"
        >
          <LogOut className="w-5 h-5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
