"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { PromotionForm } from "@/components/promotions/promotion-form";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";
import { EmptyState } from "@/components/shared/empty-state";

export default function AdminEditPromotionPage() {
  const params = useParams();
  const id = params.id as string;
  const [promotion, setPromotion] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPromotion = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/promotions/${id}`);
      const json = await res.json();
      if (json.success) {
        setPromotion(json.data);
      } else {
        setError(json.error || "Not found");
      }
    } catch {
      setError("Failed to load promotion");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPromotion();
  }, [fetchPromotion]);

  if (loading) return <DashboardSkeleton />;

  if (error || !promotion) {
    return (
      <div className="max-w-3xl mx-auto">
        <EmptyState
          icon={Pencil}
          title="Promotion not found"
          description={error || "This promotion could not be loaded."}
          action={
            <Link
              href="/admin/promotions"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold text-sm"
            >
              Back to Promotions
            </Link>
          }
        />
      </div>
    );
  }

  const initialData = {
    title: promotion.title as string,
    description: (promotion.description as string) || "",
    companyName: promotion.companyName as string,
    medicineName: (promotion.medicineName as string) || "",
    imageUrl: (promotion.imageUrl as string) || "",
    label: promotion.label as string,
    startDate: new Date(promotion.startDate as string).toISOString().split("T")[0],
    endDate: promotion.endDate
      ? new Date(promotion.endDate as string).toISOString().split("T")[0]
      : "",
    priority: promotion.priority as number,
    isActive: promotion.isActive as boolean,
  };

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
        title="Edit Promotion"
        description="Update the promotion details."
        icon={Pencil}
      />

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <PromotionForm mode="edit" promotionId={id} initialData={initialData} />
      </div>
    </div>
  );
}
