import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * Generate a random dose status for seed data.
 * @param takenPct - Probability of TAKEN (0-100)
 * @param missedPct - Probability of MISSED (0-100), remainder = SKIPPED
 * @param scheduledTime - The scheduled time (used for takenAt)
 */
function randomStatus(
  takenPct: number,
  missedPct: number,
  scheduledTime: Date
): {
  status: "TAKEN" | "MISSED" | "SKIPPED";
  takenAt: Date | null;
  skippedReason: string | null;
} {
  const roll = Math.random() * 100;
  if (roll < takenPct) {
    // Taken — add 1-15 min delay to takenAt
    const delay = Math.floor(Math.random() * 15) * 60 * 1000;
    return {
      status: "TAKEN",
      takenAt: new Date(scheduledTime.getTime() + delay),
      skippedReason: null,
    };
  }
  if (roll < takenPct + missedPct) {
    return { status: "MISSED", takenAt: null, skippedReason: null };
  }
  return {
    status: "SKIPPED",
    takenAt: null,
    skippedReason: "Not feeling well",
  };
}

/**
 * MediCare Development Seed Script
 *
 * Creates demo accounts for development and testing.
 * Credentials are documented below — change them in production!
 *
 * ┌──────────────┬──────────────────────────┬──────────────┐
 * │ Role         │ Email                    │ Password     │
 * ├──────────────┼──────────────────────────┼──────────────┤
 * │ ADMIN        │ admin@medicare.dev       │ Admin@123    │
 * │ PATIENT      │ patient@medicare.dev     │ Patient@123  │
 * │ CAREGIVER    │ caregiver@medicare.dev   │ Caregiver@1  │
 * └──────────────┴──────────────────────────┴──────────────┘
 */

async function main() {
  console.log("🌱 Seeding MediCare database...\n");

  // ── Admin User ──
  const adminPassword = await bcrypt.hash("Admin@123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@medicare.dev" },
    update: {},
    create: {
      name: "MediCare Admin",
      email: "admin@medicare.dev",
      password: adminPassword,
      role: Role.ADMIN,
    },
  });
  console.log(`✅ Admin created: ${admin.email} (${admin.id})`);

  // ── Patient User ──
  const patientPassword = await bcrypt.hash("Patient@123", 12);
  const patient = await prisma.user.upsert({
    where: { email: "patient@medicare.dev" },
    update: {},
    create: {
      name: "John Patient",
      email: "patient@medicare.dev",
      password: patientPassword,
      role: Role.PATIENT,
    },
  });
  console.log(`✅ Patient created: ${patient.email} (${patient.id})`);

  // ── Caregiver User ──
  const caregiverPassword = await bcrypt.hash("Caregiver@1", 12);
  const caregiver = await prisma.user.upsert({
    where: { email: "caregiver@medicare.dev" },
    update: {},
    create: {
      name: "Sarah Caregiver",
      email: "caregiver@medicare.dev",
      password: caregiverPassword,
      role: Role.CAREGIVER,
    },
  });
  console.log(`✅ Caregiver created: ${caregiver.email} (${caregiver.id})`);

  // ── Caregiver-Patient Connection ──
  console.log("\n🔗 Creating caregiver-patient connection...\n");

  // Clean existing connections for idempotent re-runs
  await prisma.caregiverConnection.deleteMany({
    where: { patientId: patient.id },
  });

  await prisma.caregiverConnection.create({
    data: {
      patientId: patient.id,
      caregiverId: caregiver.id,
      relationship: "Family Member",
      status: "ACTIVE",
      connectedAt: new Date(),
    },
  });
  console.log("  ✅ Sarah Caregiver ↔ John Patient (Active)");

  // ── Demo Medicines for Patient ──
  console.log("\n💊 Creating demo medicines...\n");

  // Clean existing demo medicines for idempotent re-runs
  await prisma.medicine.deleteMany({ where: { userId: patient.id } });

  // Medicine 1: Metformin — Twice daily, every day, ongoing
  const metformin = await prisma.medicine.create({
    data: {
      userId: patient.id,
      name: "Metformin",
      type: "TABLET",
      dosage: "500mg",
      frequency: "Twice daily",
      instructions: "After food, With water",
      startDate: new Date("2026-08-01"),
      endDate: null,
      isActive: true,
      schedules: {
        create: [
          { reminderTime: "08:00", dayOfWeek: null, isActive: true },
          { reminderTime: "20:00", dayOfWeek: null, isActive: true },
        ],
      },
    },
  });
  console.log(`  ✅ ${metformin.name} — Twice daily`);

  // Medicine 2: Aspirin — Once daily, weekdays only
  const aspirin = await prisma.medicine.create({
    data: {
      userId: patient.id,
      name: "Aspirin",
      type: "TABLET",
      dosage: "75mg",
      frequency: "Once daily",
      instructions: "After food",
      startDate: new Date("2026-08-10"),
      endDate: new Date("2026-12-31"),
      isActive: true,
      schedules: {
        create: [
          { reminderTime: "09:00", dayOfWeek: 1, isActive: true },
          { reminderTime: "09:00", dayOfWeek: 2, isActive: true },
          { reminderTime: "09:00", dayOfWeek: 3, isActive: true },
          { reminderTime: "09:00", dayOfWeek: 4, isActive: true },
          { reminderTime: "09:00", dayOfWeek: 5, isActive: true },
        ],
      },
    },
  });
  console.log(`  ✅ ${aspirin.name} — Once daily (Weekdays)`);

  // Medicine 3: Omeprazole — Once daily, every day, ongoing
  const omeprazole = await prisma.medicine.create({
    data: {
      userId: patient.id,
      name: "Omeprazole",
      type: "CAPSULE",
      dosage: "20mg",
      frequency: "Once daily",
      instructions: "Before food, Empty stomach",
      startDate: new Date("2026-07-15"),
      endDate: null,
      isActive: true,
      schedules: {
        create: [
          { reminderTime: "07:00", dayOfWeek: null, isActive: true },
        ],
      },
    },
  });
  console.log(`  ✅ ${omeprazole.name} — Once daily`);

  // Medicine 4: Cetirizine — Once daily, paused
  const cetirizine = await prisma.medicine.create({
    data: {
      userId: patient.id,
      name: "Cetirizine",
      type: "TABLET",
      dosage: "10mg",
      frequency: "Once daily",
      instructions: "Before bed",
      startDate: new Date("2026-06-01"),
      endDate: null,
      isActive: false, // Paused
      schedules: {
        create: [
          { reminderTime: "22:00", dayOfWeek: null, isActive: true },
        ],
      },
    },
  });
  console.log(`  ✅ ${cetirizine.name} — Once daily (Paused)`);

  // ── Historical MedicineLog Data (for Phase 4 Analytics) ──
  console.log("\n📊 Creating historical dose logs for analytics...\n");

  // Clean existing logs for idempotent re-runs
  await prisma.medicineLog.deleteMany({
    where: { medicine: { userId: patient.id } },
  });

  // Generate 30 days of historical logs
  const now = new Date();
  const logs: Array<{
    medicineId: string;
    scheduledTime: Date;
    status: "TAKEN" | "MISSED" | "SKIPPED";
    takenAt: Date | null;
    skippedReason: string | null;
  }> = [];

  for (let daysAgo = 30; daysAgo >= 1; daysAgo--) {
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    const dayOfWeek = date.getDay();

    // Metformin — twice daily, every day
    // ~85% taken, ~10% missed, ~5% skipped
    const met8am = new Date(date);
    met8am.setHours(8, 0, 0, 0);
    const met8pm = new Date(date);
    met8pm.setHours(20, 0, 0, 0);

    logs.push({
      medicineId: metformin.id,
      scheduledTime: met8am,
      ...randomStatus(85, 10, met8am),
    });
    logs.push({
      medicineId: metformin.id,
      scheduledTime: met8pm,
      ...randomStatus(80, 12, met8pm),
    });

    // Aspirin — weekdays only
    // ~90% taken
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      const asp9am = new Date(date);
      asp9am.setHours(9, 0, 0, 0);
      logs.push({
        medicineId: aspirin.id,
        scheduledTime: asp9am,
        ...randomStatus(90, 7, asp9am),
      });
    }

    // Omeprazole — daily
    // ~75% taken (intentionally lower for analytics variety)
    const ome7am = new Date(date);
    ome7am.setHours(7, 0, 0, 0);
    logs.push({
      medicineId: omeprazole.id,
      scheduledTime: ome7am,
      ...randomStatus(75, 18, ome7am),
    });
  }

  // Create all logs in batch
  for (const log of logs) {
    try {
      await prisma.medicineLog.create({ data: log });
    } catch {
      // Skip duplicates silently
    }
  }

  console.log(`  ✅ Created ${logs.length} historical dose logs`);

  console.log("\n🎉 Seeding complete!");
  console.log("\n📋 Demo Credentials:");
  console.log("───────────────────────────────────────────────");
  console.log("Admin:     admin@medicare.dev     / Admin@123");
  console.log("Patient:   patient@medicare.dev   / Patient@123");
  console.log("Caregiver: caregiver@medicare.dev / Caregiver@1");
  console.log("───────────────────────────────────────────────");
  console.log("\n💊 Demo Medicines (for Patient):");
  console.log("  • Metformin 500mg — Twice daily (Active)");
  console.log("  • Aspirin 75mg — Once daily, Weekdays (Active)");
  console.log("  • Omeprazole 20mg — Once daily (Active)");
  console.log("  • Cetirizine 10mg — Once daily (Paused)\n");

  // ── Demo Promotions ──
  console.log("📢 Creating demo promotions...\n");

  await prisma.promotion.deleteMany({});

  const promoNow = new Date();
  const dayMs = 24 * 60 * 60 * 1000;

  await prisma.promotion.createMany({
    data: [
      {
        title: "Featured Wellness Vitamins",
        description: "Explore our range of daily wellness vitamins. Featured product information for demonstration purposes.",
        companyName: "HealthPlus Labs",
        medicineName: "Daily Multivitamin Plus",
        label: "Sponsored",
        startDate: new Date(promoNow.getTime() - 10 * dayMs),
        endDate: new Date(promoNow.getTime() + 30 * dayMs),
        isActive: true,
        priority: 20,
      },
      {
        title: "Omega-3 Supplements",
        description: "Learn more about heart-healthy omega-3 supplements. Sponsored product information.",
        companyName: "NutriCare Pharma",
        medicineName: "Omega-3 Fish Oil 1000mg",
        label: "Featured",
        startDate: new Date(promoNow.getTime() - 5 * dayMs),
        isActive: true,
        priority: 10,
      },
      {
        title: "Upcoming Seasonal Immunity Pack",
        description: "New seasonal immunity support arriving soon.",
        companyName: "WellGuard Healthcare",
        medicineName: "Immunity Booster Pack",
        label: "Sponsored",
        startDate: new Date(promoNow.getTime() + 15 * dayMs),
        endDate: new Date(promoNow.getTime() + 45 * dayMs),
        isActive: true,
        priority: 15,
      },
      {
        title: "Summer Health Campaign",
        description: "This campaign has ended. Thank you for your interest.",
        companyName: "SunCare Products",
        label: "Sponsored",
        startDate: new Date(promoNow.getTime() - 60 * dayMs),
        endDate: new Date(promoNow.getTime() - 5 * dayMs),
        isActive: true,
        priority: 5,
      },
      {
        title: "Digestive Health Probiotics",
        description: "Currently inactive promotional content.",
        companyName: "BioFlora Labs",
        medicineName: "ProBio Daily",
        label: "Featured",
        startDate: new Date(promoNow.getTime() - 30 * dayMs),
        isActive: false,
        priority: 8,
      },
    ],
  });

  console.log("  ✅ 5 demo promotions created:");
  console.log("  • HealthPlus Labs — Active (priority 20)");
  console.log("  • NutriCare Pharma — Active (priority 10)");
  console.log("  • WellGuard Healthcare — Scheduled (future)");
  console.log("  • SunCare Products — Expired");
  console.log("  • BioFlora Labs — Inactive\n");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error("❌ Seed error:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
