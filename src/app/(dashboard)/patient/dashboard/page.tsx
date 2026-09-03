import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getGreeting } from "@/lib/utils";
import PatientDashboardClient from "@/components/medicine/patient-dashboard-client";

export default async function PatientDashboardPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "PATIENT") {
    redirect("/login");
  }

  const greeting = getGreeting();

  const activeMedicineCount = await prisma.medicine.count({
    where: { userId: session.user.id, isActive: true },
  });

  return (
    <PatientDashboardClient
      userName={session.user.name}
      greeting={greeting}
      activeMedicineCount={activeMedicineCount}
    />
  );
}
