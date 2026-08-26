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

  console.log("\n🎉 Seeding complete!");
  console.log("\n📋 Demo Credentials:");
  console.log("───────────────────────────────────────────────");
  console.log("Admin:     admin@medicare.dev     / Admin@123");
  console.log("Patient:   patient@medicare.dev   / Patient@123");
  console.log("Caregiver: caregiver@medicare.dev / Caregiver@1");
  console.log("───────────────────────────────────────────────\n");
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
