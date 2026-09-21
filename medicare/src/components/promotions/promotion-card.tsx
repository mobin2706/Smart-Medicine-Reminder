"use client";

import { ExternalLink, Megaphone } from "lucide-react";

interface PromotionCardProps {
  title: string;
  description: string | null;
  companyName: string;
  medicineName: string | null;
  imageUrl: string | null;
  label: string;
}

/**
 * Patient-facing promotion card.
 *
 * Clearly labeled as "Sponsored" / "Featured" and visually
 * distinct from medicine cards. No Take/Snooze/Skip controls.
 */
export function PromotionCard({
  title,
  description,
  companyName,
  medicineName,
  imageUrl,
  label,
}: PromotionCardProps) {
  return (
    <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 relative overflow-hidden">
      {/* Label badge */}
      <div className="flex items-center gap-1.5 mb-3">
        <Megaphone className="w-3.5 h-3.5 text-amber-600" />
        <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest">
          {label}
        </span>
      </div>

      <div className="flex items-start gap-3">
        {/* Image */}
        {imageUrl && (
          <div className="w-14 h-14 rounded-xl bg-white border border-amber-200 overflow-hidden shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={`${companyName} product`}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Content */}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-amber-700 mb-0.5">
            {companyName}
          </p>
          <p className="text-sm font-bold text-slate-800 leading-tight mb-1">
            {title}
          </p>
          {medicineName && (
            <p className="text-xs text-slate-600 mb-1">{medicineName}</p>
          )}
          {description && (
            <p className="text-xs text-slate-500 line-clamp-2">{description}</p>
          )}
        </div>
      </div>
    </div>
  );
}
