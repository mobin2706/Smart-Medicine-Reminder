import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Pill, CalendarDays, Plus, Clock, FileText, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { MedicineTypeIcon } from "@/components/medicine/medicine-type-icon";
import { formatTime } from "@/lib/utils";
import type { MedicineType } from "@prisma/client";

interface GroupedScheduleItem {
  id: string;
  medicineId: string;
  name: string;
  dosage: string;
  type: MedicineType;
  instructions: string | null;
  reminderTime: string;
  isActive: boolean;
}

export default async function TodaySchedulePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  // Get current day of week (0 = Sunday, 6 = Saturday) and today's date boundary
  const today = new Date();
  const todayDayOfWeek = today.getDay();
  const todayStart = new Date(today.setHours(0, 0, 0, 0));
  const todayEnd = new Date(today.setHours(23, 59, 59, 999));

  // Fetch active medicines with schedules matching today
  const medicines = await prisma.medicine.findMany({
    where: {
      userId: session.user.id,
      isActive: true,
      startDate: { lte: todayEnd },
      OR: [
        { endDate: null },
        { endDate: { gte: todayStart } },
      ],
    },
    include: {
      schedules: {
        where: {
          isActive: true,
          OR: [
            { dayOfWeek: null },
            { dayOfWeek: todayDayOfWeek },
          ],
        },
      },
    },
  });

  // Flatten and map to items
  const scheduleItems: GroupedScheduleItem[] = [];
  for (const med of medicines) {
    for (const sched of med.schedules) {
      scheduleItems.push({
        id: sched.id,
        medicineId: med.id,
        name: med.name,
        dosage: med.dosage,
        type: med.type,
        instructions: med.instructions,
        reminderTime: sched.reminderTime,
        isActive: med.isActive,
      });
    }
  }

  // Sort chronologically by reminderTime
  scheduleItems.sort((a, b) => a.reminderTime.localeCompare(b.reminderTime));

  // Grouping periods
  const morningItems: GroupedScheduleItem[] = [];
  const afternoonItems: GroupedScheduleItem[] = [];
  const eveningItems: GroupedScheduleItem[] = [];
  const nightItems: GroupedScheduleItem[] = [];

  for (const item of scheduleItems) {
    const hour = parseInt(item.reminderTime.split(":")[0], 10);
    if (hour >= 5 && hour < 12) {
      morningItems.push(item);
    } else if (hour >= 12 && hour < 17) {
      afternoonItems.push(item);
    } else if (hour >= 17 && hour < 21) {
      eveningItems.push(item);
    } else {
      // 21:00 to 04:59
      nightItems.push(item);
    }
  }

  const hasItems = scheduleItems.length > 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="Today's Schedule"
        description="Your scheduled doses for today. Keep track of what's coming up."
        icon={CalendarDays}
        action={
          <Link
            href="/patient/medicines/add"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold text-base hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all shadow-sm"
          >
            <Plus className="w-5 h-5" />
            Add Medicine
          </Link>
        }
      />

      {!hasItems ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={CalendarDays}
            title="No medicines scheduled for today"
            description="Add medicines and set up schedules to view your daily timeline here."
            action={
              <Link
                href="/patient/medicines/add"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold text-base hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all shadow-sm"
              >
                <Plus className="w-5 h-5" />
                Schedule Your First Medicine
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Periods Timeline */}
          {renderPeriodSection("Morning (5:00 AM - 11:59 AM)", morningItems)}
          {renderPeriodSection("Afternoon (12:00 PM - 4:59 PM)", afternoonItems)}
          {renderPeriodSection("Evening (5:00 PM - 8:59 PM)", eveningItems)}
          {renderPeriodSection("Night (9:00 PM - 4:59 AM)", nightItems)}
        </div>
      )}
    </div>
  );
}

function renderPeriodSection(title: string, items: GroupedScheduleItem[]) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="text-base font-bold text-slate-400 uppercase tracking-wider pl-1">
        {title}
      </h2>
      <div className="grid grid-cols-1 gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4 card-hover"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <MedicineTypeIcon type={item.type} size="md" />
              <div className="min-w-0">
                <Link
                  href={`/patient/medicines/${item.medicineId}`}
                  className="text-base font-bold text-slate-800 hover:text-primary-600 transition-colors truncate block min-h-0"
                >
                  {item.name}
                </Link>
                <div className="flex items-center gap-3 text-sm text-slate-500 mt-0.5">
                  <span>{item.dosage}</span>
                  {item.instructions && (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      <span className="flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        {item.instructions}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 text-slate-600 border border-slate-200">
                <Clock className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-semibold">{formatTime(item.reminderTime)}</span>
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 bg-slate-50 border border-slate-200/60 px-2.5 py-1.5 rounded-lg">
                Scheduled
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
