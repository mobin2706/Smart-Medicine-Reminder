import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import {
  LayoutDashboard,
  Pill,
  CheckCircle2,
  Clock,
  XCircle,
  CalendarDays,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { getGreeting } from "@/lib/utils";
import Link from "next/link";

export default async function PatientDashboard() {
  const session = await auth();
  if (!session?.user || session.user.role !== "PATIENT") {
    redirect("/login");
  }

  const greeting = getGreeting();
  const firstName = session.user.name.split(" ")[0];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-primary-600 via-primary-700 to-primary-800 rounded-2xl p-6 lg:p-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-white/5 -translate-y-1/4 translate-x-1/4" />
        <div className="absolute bottom-0 left-1/2 w-32 h-32 rounded-full bg-white/5 translate-y-1/2" />
        <div className="relative z-10">
          <p className="text-primary-100 text-base mb-1">{greeting}</p>
          <h1 className="text-2xl lg:text-3xl font-bold mb-2">
            Welcome back, {firstName}! 👋
          </h1>
          <p className="text-primary-200 text-base max-w-lg">
            Here&apos;s your medicine overview for today. Stay on track with your health.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <StatCard
          label="Today's Medicines"
          value="—"
          icon={Pill}
          color="primary"
        />
        <StatCard
          label="Taken"
          value="—"
          icon={CheckCircle2}
          color="success"
        />
        <StatCard
          label="Pending"
          value="—"
          icon={Clock}
          color="warning"
        />
        <StatCard
          label="Missed"
          value="—"
          icon={XCircle}
          color="destructive"
        />
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                <CalendarDays className="w-5 h-5 text-primary-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                Today&apos;s Schedule
              </h2>
            </div>
            <Link
              href="/patient/schedule"
              className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1 min-h-0"
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <EmptyState
            icon={CalendarDays}
            title="No medicines scheduled"
            description="Add your medicines to see today's schedule. Your reminders will appear here."
            action={
              <Link
                href="/patient/medicines"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition-all"
              >
                <Pill className="w-4 h-4" />
                Add Medicine
              </Link>
            }
          />
        </div>

        {/* Adherence Preview */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-success-50 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-success-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                Weekly Adherence
              </h2>
            </div>
            <Link
              href="/patient/progress"
              className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1 min-h-0"
            >
              Details
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <EmptyState
            icon={TrendingUp}
            title="No data yet"
            description="Your adherence trends will appear here once you start tracking your medicines."
          />
        </div>
      </div>
    </div>
  );
}
