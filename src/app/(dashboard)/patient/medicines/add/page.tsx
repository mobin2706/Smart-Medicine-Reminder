import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MedicineForm } from "@/components/medicine/medicine-form";

export default function AddMedicinePage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/patient/medicines"
          className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors min-h-0"
          aria-label="Back to medicines"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <span className="text-sm font-semibold text-slate-500">Back to medicines</span>
      </div>

      <PageHeader
        title="Add Medicine"
        description="Set up your medicine dosage and schedule reminders."
      />

      <MedicineForm />
    </div>
  );
}
