import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { PromotionForm } from "@/components/promotions/promotion-form";
import { Plus } from "lucide-react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function AdminNewPromotionPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-fade-in">
      <Link
        href="/admin/promotions"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Promotions
      </Link>

      <PageHeader
        title="Add Promotion"
        description="Create a new sponsored or featured healthcare-product promotion."
        icon={Plus}
      />

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <PromotionForm mode="create" />
      </div>
    </div>
  );
}
