"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";

interface PromotionFormData {
  title: string;
  description: string;
  companyName: string;
  medicineName: string;
  imageUrl: string;
  label: string;
  startDate: string;
  endDate: string;
  priority: number;
  isActive: boolean;
}

interface PromotionFormProps {
  initialData?: Partial<PromotionFormData>;
  promotionId?: string;
  mode: "create" | "edit";
}

export function PromotionForm({
  initialData,
  promotionId,
  mode,
}: PromotionFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const [form, setForm] = useState<PromotionFormData>({
    title: initialData?.title || "",
    description: initialData?.description || "",
    companyName: initialData?.companyName || "",
    medicineName: initialData?.medicineName || "",
    imageUrl: initialData?.imageUrl || "",
    label: initialData?.label || "Sponsored",
    startDate: initialData?.startDate || new Date().toISOString().split("T")[0],
    endDate: initialData?.endDate || "",
    priority: initialData?.priority ?? 0,
    isActive: initialData?.isActive ?? true,
  });

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? (e.target as HTMLInputElement).checked
          : type === "number"
            ? parseInt(value) || 0
            : value,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors([]);

    const payload = {
      ...form,
      description: form.description || null,
      medicineName: form.medicineName || null,
      imageUrl: form.imageUrl || null,
      endDate: form.endDate || null,
    };

    try {
      const url =
        mode === "create"
          ? "/api/admin/promotions"
          : `/api/admin/promotions/${promotionId}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrors(data.errors || [data.error || "Failed to save"]);
        return;
      }

      router.push("/admin/promotions");
      router.refresh();
    } catch {
      setErrors(["Network error. Please try again."]);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      {errors.length > 0 && (
        <div className="bg-destructive-50 border border-destructive-200 rounded-xl p-4">
          {errors.map((err, i) => (
            <p key={i} className="text-sm text-destructive-700 font-semibold">
              {err}
            </p>
          ))}
        </div>
      )}

      {/* Title */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1.5">
          Promotion Title <span className="text-destructive-500">*</span>
        </label>
        <input
          type="text"
          name="title"
          value={form.title}
          onChange={handleChange}
          required
          maxLength={120}
          placeholder="Featured Wellness Product"
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
      </div>

      {/* Company Name */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1.5">
          Company Name <span className="text-destructive-500">*</span>
        </label>
        <input
          type="text"
          name="companyName"
          value={form.companyName}
          onChange={handleChange}
          required
          maxLength={120}
          placeholder="Example Healthcare"
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
      </div>

      {/* Medicine / Product Name */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1.5">
          Medicine / Product Name
        </label>
        <input
          type="text"
          name="medicineName"
          value={form.medicineName}
          onChange={handleChange}
          placeholder="Example Product"
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1.5">
          Description
        </label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          maxLength={500}
          rows={3}
          placeholder="Learn more about this featured healthcare product."
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
        />
        <p className="text-xs text-slate-400 mt-1">
          {form.description.length}/500 characters
        </p>
      </div>

      {/* Image URL */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1.5">
          Image URL
        </label>
        <input
          type="url"
          name="imageUrl"
          value={form.imageUrl}
          onChange={handleChange}
          placeholder="https://example.com/image.jpg"
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
      </div>

      {/* Label */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1.5">
          Label
        </label>
        <select
          name="label"
          value={form.label}
          onChange={handleChange}
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        >
          <option value="Sponsored">Sponsored</option>
          <option value="Featured">Featured</option>
        </select>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1.5">
            Start Date <span className="text-destructive-500">*</span>
          </label>
          <input
            type="date"
            name="startDate"
            value={form.startDate}
            onChange={handleChange}
            required
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1.5">
            End Date
          </label>
          <input
            type="date"
            name="endDate"
            value={form.endDate}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
          <p className="text-xs text-slate-400 mt-1">
            Leave empty for no expiration
          </p>
        </div>
      </div>

      {/* Priority */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1.5">
          Priority (0–100)
        </label>
        <input
          type="number"
          name="priority"
          value={form.priority}
          onChange={handleChange}
          min={0}
          max={100}
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
        <p className="text-xs text-slate-400 mt-1">
          Higher priority promotions appear first
        </p>
      </div>

      {/* Active Toggle */}
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          name="isActive"
          checked={form.isActive}
          onChange={handleChange}
          id="isActive"
          className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
        />
        <label htmlFor="isActive" className="text-sm font-bold text-slate-700">
          Active
        </label>
        <span className="text-xs text-slate-400">
          Inactive promotions are never shown to patients
        </span>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-all shadow-sm disabled:opacity-50"
      >
        {saving ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Save className="w-4 h-4" />
        )}
        {mode === "create" ? "Create Promotion" : "Save Changes"}
      </button>
    </form>
  );
}
