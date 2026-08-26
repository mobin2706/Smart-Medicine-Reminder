import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Pill,
  CalendarDays,
  Clock,
  Plus,
  ArrowRight,
  TrendingUp,
  Activity,
  Calendar,
  FileText,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { MedicineTypeIcon } from "@/components/medicine/medicine-type-icon";
import { getGreeting, formatTime, formatDate } from "@/lib/utils";

export default async function PatientDashboardPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "PATIENT") {
    redirect("/login");
  }

  const userId = session.user.id;
  const greeting = getGreeting();
  const firstName = session.user.name.split(" ")[0];

  // ─── Today's Date Boundaries ───
  const today = new Date();
  const todayDayOfWeek = today.getDay();
  const todayStart = new Date(today.setHours(0, 0, 0, 0));
  const todayEnd = new Date(today.setHours(23, 59, 59, 999));

  // Current time as "HH:mm"
  const nowHour = new Date().getHours().toString().padStart(2, "0");
  const nowMin = new Date().getMinutes().toString().padStart(2, "0");
  const currentTimeStr = `${nowHour}:${nowMin}`;

  // ─── Database Fetches ───

  // 1. Total Active Medicines
  const activeCount = await prisma.medicine.count({
    where: { userId, isActive: true },
  });

  // 2. Today's Schedules
  const todaySchedules = await prisma.medicineSchedule.findMany({
    where: {
      medicine: {
        userId,
        isActive: true,
        startDate: { lte: todayEnd },
        OR: [
          { endDate: null },
          { endDate: { gte: todayStart } },
        ],
      },
      isActive: true,
      OR: [
        { dayOfWeek: null },
        { dayOfWeek: todayDayOfWeek },
      ],
    },
    include: {
      medicine: true,
    },
    orderBy: {
      reminderTime: "asc",
    },
  });

  // 3. Recently Added (take 3)
  const recentlyAdded = await prisma.medicine.findMany({
    where: { userId },
    take: 3,
    orderBy: { createdAt: "desc" },
    include: {
      schedules: true,
    },
  });

  // ─── Statistics Calculation ───
  const totalScheduledToday = todaySchedules.length;
  
  // Upcoming are scheduled items where time is >= now
  const upcomingSchedules = todaySchedules.filter(
    (s) => s.reminderTime >= currentTimeStr
  );
  const totalUpcomingCount = upcomingSchedules.length;

  // Next scheduled dose
  const nextSchedule = upcomingSchedules[0] || null;

  const hasMedicines = activeCount > 0 || recentlyAdded.length > 0;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary-600 via-primary-700 to-primary-800 rounded-2xl p-6 lg:p-8 text-white relative overflow-hidden shadow-sm">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-white/5 -translate-y-1/4 translate-x-1/4" />
        <div className="absolute bottom-0 left-1/2 w-32 h-32 rounded-full bg-white/5 translate-y-1/2" />
        <div className="relative z-10">
          <p className="text-primary-100 text-sm font-semibold mb-1">
            {greeting}
          </p>
          <h1 className="text-2xl lg:text-3xl font-extrabold mb-2 tracking-tight">
            Welcome, {firstName}! 👋
          </h1>
          <p className="text-primary-200 text-base max-w-lg">
            Never miss a dose. Here is your overview for today. Stay healthy and connected.
          </p>
        </div>
      </div>

      {!hasMedicines ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={Pill}
            title="Keep track of your medicines"
            description="Add your daily or weekly medicines here. You can set customized times, dosage options, and instructions. Your schedule will automatically calculate daily."
            action={
              <Link
                href="/patient/medicines/add"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-primary-600 text-white font-semibold text-base hover:bg-primary-700 transition-all shadow-sm"
              >
                <Plus className="w-5 h-5" />
                Add Your First Medicine
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Today's Scheduled"
              value={totalScheduledToday}
              icon={CalendarDays}
              color="primary"
            />
            <StatCard
              label="Active Medicines"
              value={activeCount}
              icon={Pill}
              color="secondary"
            />
            <StatCard
              label="Upcoming Today"
              value={totalUpcomingCount}
              icon={Clock}
              color="warning"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Col: Next Dose & Today's Timeline */}
            <div className="lg:col-span-2 space-y-6">
              {/* Next Dose */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-400 uppercase tracking-wider mb-4 pl-1">
                  Next Scheduled Dose
                </h2>

                {nextSchedule ? (
                  <div className="flex items-center justify-between gap-4 p-4 bg-primary-50/50 rounded-2xl border border-primary-100">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <MedicineTypeIcon type={nextSchedule.medicine.type} size="md" />
                      <div className="min-w-0">
                        <Link
                          href={`/patient/medicines/${nextSchedule.medicine.id}`}
                          className="text-base font-bold text-slate-800 hover:text-primary-600 transition-colors truncate block min-h-0"
                        >
                          {nextSchedule.medicine.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 mt-1">
                          <span className="font-semibold text-slate-700">
                            {nextSchedule.medicine.dosage}
                          </span>
                          {nextSchedule.medicine.instructions && (
                            <>
                              <span className="w-1 h-1 rounded-full bg-slate-300" />
                              <span className="flex items-center gap-1">
                                <FileText className="w-3.5 h-3.5 text-slate-400" />
                                {nextSchedule.medicine.instructions}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-primary-700 border border-primary-200 shadow-sm shrink-0">
                      <Clock className="w-4 h-4 text-primary-600" />
                      <span className="text-sm font-bold">
                        {formatTime(nextSchedule.reminderTime)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 text-slate-500 text-sm bg-slate-50 rounded-xl border border-slate-100">
                    No more scheduled doses remaining for today.
                  </div>
                )}
              </div>

              {/* Today's Timeline */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="flex items-center justify-between p-5 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center">
                      <Activity className="w-5 h-5 text-slate-500" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">
                      Today&apos;s Doses
                    </h3>
                  </div>
                  <Link
                    href="/patient/schedule"
                    className="text-sm text-primary-600 font-semibold hover:text-primary-700 flex items-center gap-1 min-h-0"
                  >
                    Full Schedule
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                {todaySchedules.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-sm">
                    No schedules set for today.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {todaySchedules.slice(0, 4).map((sched) => (
                      <div
                        key={sched.id}
                        className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MedicineTypeIcon type={sched.medicine.type} size="sm" />
                          <div className="min-w-0">
                            <span className="text-sm font-bold text-slate-800 truncate block">
                              {sched.medicine.name}
                            </span>
                            <span className="text-xs text-slate-500">
                              {sched.medicine.dosage}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="text-xs font-semibold text-slate-600 px-2 py-1 bg-slate-100 rounded-lg">
                            {formatTime(sched.reminderTime)}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Scheduled
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Col: Quick Actions & Recently Added */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider pl-1">
                  Quick Actions
                </h3>
                <div className="grid grid-cols-1 gap-2.5">
                  <Link
                    href="/patient/medicines/add"
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50/30 transition-all font-semibold text-sm text-slate-700 hover:text-primary-700"
                  >
                    <span>Add New Medicine</span>
                    <Plus className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link
                    href="/patient/medicines"
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50/30 transition-all font-semibold text-sm text-slate-700 hover:text-primary-700"
                  >
                    <span>View All Medicines</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>
                </div>
              </div>

              {/* Recently Added */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider pl-1">
                  Recently Added
                </h3>

                {recentlyAdded.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-4">
                    No medicines added yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {recentlyAdded.map((med) => (
                      <div
                        key={med.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-100"
                      >
                        <MedicineTypeIcon type={med.type} size="sm" />
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/patient/medicines/${med.id}`}
                            className="text-sm font-bold text-slate-800 hover:text-primary-600 truncate block transition-colors min-h-0"
                          >
                            {med.name}
                          </Link>
                          <p className="text-xs text-slate-400 truncate">
                            Added: {formatDate(med.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
