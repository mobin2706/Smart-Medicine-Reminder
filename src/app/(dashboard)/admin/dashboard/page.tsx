import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Users,
  Pill,
  CheckCircle2,
  AlertTriangle,
  Megaphone,
  BarChart3,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { getGreeting } from "@/lib/utils";
import Link from "next/link";

export default async function AdminDashboard() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const greeting = getGreeting();
  const firstName = session.user.name.split(" ")[0];

  // Fetch live stats
  const now = new Date();
  const [userCount, patientCount, caregiverCount, medicineCount, promoStats] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "PATIENT" } }),
      prisma.user.count({ where: { role: "CAREGIVER" } }),
      prisma.medicine.count({ where: { isActive: true } }),
      prisma.promotion.findMany({
        select: { isActive: true, startDate: true, endDate: true },
      }),
    ]);

  const activePromos = promoStats.filter(
    (p) =>
      p.isActive &&
      now >= p.startDate &&
      (!p.endDate || now <= p.endDate)
  ).length;
  const scheduledPromos = promoStats.filter(
    (p) => p.isActive && now < p.startDate
  ).length;
  const expiredPromos = promoStats.filter(
    (p) => p.isActive && p.endDate && now > p.endDate
  ).length;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-slate-800 via-slate-900 to-slate-950 rounded-2xl p-6 lg:p-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-white/5 -translate-y-1/4 translate-x-1/4" />
        <div className="absolute bottom-0 left-1/2 w-32 h-32 rounded-full bg-white/5 translate-y-1/2" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-5 h-5 text-primary-400" />
            <p className="text-slate-300 text-sm font-medium">Admin Panel</p>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold mb-2">
            {greeting}, {firstName}
          </h1>
          <p className="text-slate-400 text-base max-w-lg">
            Manage users, promotions, and monitor the platform health.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 lg:gap-4">
        <StatCard
          label="Total Users"
          value={userCount}
          icon={Users}
          color="primary"
        />
        <StatCard
          label="Patients"
          value={patientCount}
          icon={Users}
          color="secondary"
        />
        <StatCard
          label="Caregivers"
          value={caregiverCount}
          icon={Users}
          color="success"
        />
        <StatCard
          label="Active Medicines"
          value={medicineCount}
          icon={Pill}
          color="primary"
        />
        <StatCard
          label="Active Promos"
          value={activePromos}
          icon={Megaphone}
          color="warning"
        />
        <StatCard
          label="Scheduled"
          value={scheduledPromos}
          icon={CheckCircle2}
          color="success"
        />
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Users */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                Recent Users
              </h2>
            </div>
            <Link
              href="/admin/users"
              className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1 min-h-0"
            >
              Manage
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <EmptyState
            icon={Users}
            title="User data will appear here"
            description="Recent user registrations and activity will be displayed in this section."
          />
        </div>

        {/* Promotions */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-warning-50 flex items-center justify-center">
                <Megaphone className="w-5 h-5 text-warning-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                Promotions
              </h2>
            </div>
            <Link
              href="/admin/promotions"
              className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1 min-h-0"
            >
              Manage
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-success-50 rounded-xl p-3 border border-success-100">
                <p className="text-xl font-extrabold text-success-700">{activePromos}</p>
                <p className="text-[10px] font-bold text-success-600 uppercase">Active</p>
              </div>
              <div className="bg-primary-50 rounded-xl p-3 border border-primary-100">
                <p className="text-xl font-extrabold text-primary-700">{scheduledPromos}</p>
                <p className="text-[10px] font-bold text-primary-600 uppercase">Scheduled</p>
              </div>
              <div className="bg-slate-100 rounded-xl p-3 border border-slate-200">
                <p className="text-xl font-extrabold text-slate-600">{expiredPromos}</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase">Expired</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
