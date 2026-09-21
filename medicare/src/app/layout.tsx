import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MediCare — Smart Medicine Reminder",
  description:
    "Never miss a dose. MediCare helps patients manage medicine schedules while enabling caregivers to monitor important missed doses.",
  keywords: [
    "medicine reminder",
    "healthcare",
    "caregiver monitoring",
    "adherence tracking",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
