import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { MedicineDetailsClient } from "@/components/medicine/medicine-details-client";
import { ErrorState } from "@/components/shared/error-state";

interface MedicineDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function MedicineDetailsPage({
  params,
}: MedicineDetailsPageProps) {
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
      schedules: {
        orderBy: { reminderTime: "asc" },
      },
    },
  });

  if (!medicine) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <ErrorState
          title="Medicine Not Found"
          message="The medicine you are trying to view does not exist or you do not have permission to view it."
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

  return (
    <div className="max-w-6xl mx-auto">
      <MedicineDetailsClient medicine={medicine} />
    </div>
  );
}
