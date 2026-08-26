import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { MedicineForm } from "@/components/medicine/medicine-form";
import { ErrorState } from "@/components/shared/error-state";

interface EditMedicinePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditMedicinePage({
  params,
}: EditMedicinePageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const { id } = await params;

  // Fetch medicine and verify ownership
  const medicine = await prisma.medicine.findFirst({
    where: {
      id,
      userId: session.user.id,
    },
    include: {
      schedules: true,
    },
  });

  if (!medicine) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <ErrorState
          title="Medicine Not Found"
          message="The medicine you are trying to edit does not exist or you do not have permission to view it."
          action={
            <Link
              href="/patient/medicines"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold text-base hover:bg-primary-700 transition-all"
            >
              Back to Medicines
            </Link>
          }
        />
      </div>
    );
  }

  // ─── Parse schedules into form structure ───
  // Group by reminderTime
  const scheduleMap = new Map<string, number[]>();
  for (const s of medicine.schedules) {
    const time = s.reminderTime;
    const currentDays = scheduleMap.get(time) || [];
    if (s.dayOfWeek !== null) {
      currentDays.push(s.dayOfWeek);
    }
    scheduleMap.set(time, currentDays);
  }

  const schedules = Array.from(scheduleMap.entries()).map(([time, days]) => ({
    time,
    days: days.sort((a, b) => a - b),
  }));

  const initialData = {
    name: medicine.name,
    type: medicine.type,
    dosage: medicine.dosage,
    frequency: medicine.frequency,
    instructions: medicine.instructions || "",
    startDate: medicine.startDate.toISOString().split("T")[0],
    endDate: medicine.endDate
      ? medicine.endDate.toISOString().split("T")[0]
      : "",
    isOngoing: !medicine.endDate,
    schedules,
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/patient/medicines/${medicine.id}`}
          className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors min-h-0"
          aria-label="Back to medicine details"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <span className="text-sm font-semibold text-slate-500">Back to details</span>
      </div>

      <PageHeader
        title="Edit Medicine"
        description={`Update details for ${medicine.name}`}
      />

      <MedicineForm
        initialData={initialData}
        medicineId={medicine.id}
        isEditing={true}
      />
    </div>
  );
}
