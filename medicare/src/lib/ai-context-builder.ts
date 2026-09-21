import { prisma } from "@/lib/prisma";

/**
 * Build safe, structured context from the patient's own data.
 *
 * Only retrieves data owned by the authenticated patient.
 * Never includes other patients' data, admin data, or secrets.
 */
export async function buildPatientContext(userId: string): Promise<string> {
  // Get user timezone
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, timezone: true },
  });

  const timezone = user?.timezone || "Asia/Kolkata";
  const firstName = user?.name?.split(" ")[0] || "User";

  // Calculate today's boundaries
  const now = new Date();
  const userNow = new Date(
    now.toLocaleString("en-US", { timeZone: timezone })
  );
  const todayStart = new Date(userNow);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(userNow);
  todayEnd.setHours(23, 59, 59, 999);

  const utcOffset = now.getTime() - userNow.getTime();
  const utcTodayStart = new Date(todayStart.getTime() + utcOffset);
  const utcTodayEnd = new Date(todayEnd.getTime() + utcOffset);

  // 7 days ago for adherence
  const sevenDaysAgo = new Date(utcTodayStart);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // Fetch data in parallel
  const [medicines, todayLogs, weekLogs] = await Promise.all([
    // Active medicines with schedules
    prisma.medicine.findMany({
      where: { userId, isActive: true },
      select: {
        name: true,
        type: true,
        dosage: true,
        frequency: true,
        instructions: true,
        schedules: {
          where: { isActive: true },
          select: { reminderTime: true, dayOfWeek: true },
        },
      },
      orderBy: { name: "asc" },
    }),

    // Today's dose logs
    prisma.medicineLog.findMany({
      where: {
        medicine: { userId },
        scheduledTime: { gte: utcTodayStart, lte: utcTodayEnd },
      },
      include: {
        medicine: { select: { name: true, dosage: true } },
      },
      orderBy: { scheduledTime: "asc" },
    }),

    // Last 7 days for adherence summary
    prisma.medicineLog.findMany({
      where: {
        medicine: { userId },
        scheduledTime: { gte: sevenDaysAgo, lte: utcTodayEnd },
        status: { in: ["TAKEN", "MISSED", "SKIPPED"] },
      },
      select: { status: true },
    }),
  ]);

  // Build context
  const lines: string[] = [];

  lines.push(`Patient Name: ${firstName}`);
  lines.push(`Current Date: ${userNow.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}`);
  lines.push(`Current Time: ${userNow.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}`);
  lines.push(`Timezone: ${timezone}`);
  lines.push("");

  // Active medicines
  lines.push(`## Active Medicines (${medicines.length})`);
  if (medicines.length === 0) {
    lines.push("No active medicines saved.");
  } else {
    for (const med of medicines) {
      const scheduleStr = med.schedules
        .map((s) => {
          const [h, m] = s.reminderTime.split(":").map(Number);
          const period = h >= 12 ? "PM" : "AM";
          const displayH = h % 12 || 12;
          const time = `${displayH}:${m.toString().padStart(2, "0")} ${period}`;
          const day = s.dayOfWeek !== null ? ` (${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][s.dayOfWeek]})` : "";
          return time + day;
        })
        .join(", ");
      lines.push(`- ${med.name} (${med.dosage}, ${med.frequency}): ${scheduleStr}`);
      if (med.instructions) {
        lines.push(`  Instructions: ${med.instructions}`);
      }
    }
  }
  lines.push("");

  // Today's schedule
  lines.push(`## Today's Schedule (${todayLogs.length} doses)`);
  if (todayLogs.length === 0) {
    lines.push("No doses scheduled for today.");
  } else {
    const taken = todayLogs.filter((l) => l.status === "TAKEN").length;
    const missed = todayLogs.filter((l) => l.status === "MISSED").length;
    const pending = todayLogs.filter((l) => l.status === "PENDING" || l.status === "SNOOZED").length;
    const skipped = todayLogs.filter((l) => l.status === "SKIPPED").length;

    lines.push(`Summary: ${taken} taken, ${pending} pending, ${missed} missed, ${skipped} skipped`);
    lines.push("");

    for (const log of todayLogs) {
      const time = new Date(log.scheduledTime).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: timezone,
      });
      lines.push(`- ${log.medicine.name} (${log.medicine.dosage}) at ${time} → ${log.status}`);
    }
  }
  lines.push("");

  // 7-day adherence
  if (weekLogs.length > 0) {
    const weekTaken = weekLogs.filter((l) => l.status === "TAKEN").length;
    const weekMissed = weekLogs.filter((l) => l.status === "MISSED").length;
    const weekSkipped = weekLogs.filter((l) => l.status === "SKIPPED").length;
    const finalized = weekTaken + weekMissed;
    const rate = finalized > 0 ? Math.round((weekTaken / finalized) * 100) : null;

    lines.push("## 7-Day Adherence");
    lines.push(`- Taken: ${weekTaken}`);
    lines.push(`- Missed: ${weekMissed}`);
    lines.push(`- Skipped: ${weekSkipped}`);
    if (rate !== null) {
      lines.push(`- Completion Rate: ${rate}%`);
    }
  }

  return lines.join("\n");
}
