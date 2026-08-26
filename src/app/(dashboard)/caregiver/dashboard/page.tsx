import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import {
  LayoutDashboard,
  Users,
  AlertTriangle,
  CheckCircle2,
  UserPlus,
  ArrowRight,
  Heart,
} from "lucide-react";
import { getGreeting } from "@/lib/utils";
import Link from "next/link";

export default async function CaregiverDashboard() {
  const session = await auth();
  if (!session?.user || session.user.role !== "CAREGIVER") {
    redirect("/login");
  }

  const greeting = getGreeting();
  const firstName = session.user.name.split(" ")[0];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-secondary-600 via-secondary-700 to-secondary-800 rounded-2xl p-6 lg:p-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-white/5 -translate-y-1/4 translate-x-1/4" />
        <div className="absolute bottom-0 left-1/2 w-32 h-32 rounded-full bg-white/5 translate-y-1/2" />
        <div className="relative z-10">
          <p className="text-secondary-100 text-base mb-1">{greeting}</p>
          <h1 className="text-2xl lg:text-3xl font-bold mb-2">
            Welcome back, {firstName}! 🩺
          </h1>
          <p className="text-secondary-200 text-base max-w-lg">
            Monitor your connected patients and stay informed about their medicine adherence.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <StatCard
          label="Connected Patients"
          value="—"
          icon={Users}
          color="primary"
        />
        <StatCard
          label="On Track"
          value="—"
          icon={CheckCircle2}
          color="success"
        />
        <StatCard
          label="Need Attention"
          value="—"
          icon={AlertTriangle}
          color="warning"
        />
        <StatCard
          label="Missed Today"
          value="—"
          icon={AlertTriangle}
          color="destructive"
        />
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Connected Patients */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                Connected Patients
              </h2>
            </div>
            <Link
              href="/caregiver/patients"
              className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1 min-h-0"
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <EmptyState
            icon={Users}
            title="No patients connected"
            description="Connect with patients to monitor their medicine schedules and receive alerts for missed doses."
            action={
              <Link
                href="/caregiver/patients"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-secondary-600 text-white text-sm font-semibold hover:bg-secondary-700 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                Connect Patient
              </Link>
            }
          />
        </div>

        {/* Recent Alerts */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-warning-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-warning-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                Recent Alerts
              </h2>
            </div>
            <Link
              href="/caregiver/alerts"
              className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1 min-h-0"
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <EmptyState
            icon={Heart}
            title="All clear!"
            description="No missed dose alerts. Your connected patients are on track."
          />
        </div>
      </div>
    </div>
  );
}
