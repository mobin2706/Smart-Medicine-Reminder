import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getGreeting } from "@/lib/utils";
import { CaregiverDashboardClient } from "@/components/caregiver/caregiver-dashboard-client";

export default async function CaregiverDashboard() {
  const session = await auth();
  if (!session?.user || session.user.role !== "CAREGIVER") {
    redirect("/login");
  }

  const greeting = getGreeting();
  const firstName = session.user.name.split(" ")[0];

  return (
    <CaregiverDashboardClient userName={firstName} greeting={greeting} />
  );
}
