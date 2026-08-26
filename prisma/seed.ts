import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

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
