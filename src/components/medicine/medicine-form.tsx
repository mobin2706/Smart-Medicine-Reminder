"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Pill,
  Clock,
  CalendarDays,
  FileText,
  Plus,
  X,
  Loader2,
  AlertCircle,
  ArrowLeft,
  Check,
} from "lucide-react";
import { MedicineTypeIcon, getMedicineTypeOptions } from "./medicine-type-icon";
import type { MedicineType } from "@prisma/client";

// ─── Types ───

interface ScheduleEntry {
  time: string; // HH:mm
  days: number[]; // 0-6, empty = every day
}

interface MedicineFormData {
  name: string;
  type: MedicineType;
  dosage: string;
  frequency: string;
  instructions: string;
  startDate: string;
  endDate: string;
  isOngoing: boolean;
  schedules: ScheduleEntry[];
}

interface MedicineFormProps {
  initialData?: MedicineFormData;
  medicineId?: string;
  isEditing?: boolean;
}

const FREQUENCY_OPTIONS = [
  { value: "Once daily", times: 1 },
  { value: "Twice daily", times: 2 },
  { value: "Three times daily", times: 3 },
  { value: "Custom", times: 0 },
];

const INSTRUCTION_OPTIONS = [
  "Before food",
  "After food",
  "With food",
  "Before bed",
  "Empty stomach",
  "With water",
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const DEFAULT_TIMES: Record<number, string[]> = {
  1: ["09:00"],
  2: ["09:00", "21:00"],
  3: ["08:00", "14:00", "21:00"],
};

function getDefaultData(): MedicineFormData {
  return {
    name: "",
    type: "TABLET" as MedicineType,
    dosage: "",
    frequency: "Once daily",
    instructions: "",
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    isOngoing: true,
    schedules: [{ time: "09:00", days: [] }],
  };
}

// ─── Component ───

export function MedicineForm({
  initialData,
  medicineId,
  isEditing = false,
}: MedicineFormProps) {
  const router = useRouter();
  const [form, setForm] = useState<MedicineFormData>(
    initialData || getDefaultData()
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const typeOptions = getMedicineTypeOptions();

  // ─── Handlers ───

  function updateField<K extends keyof MedicineFormData>(
    key: K,
    value: MedicineFormData[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function handleFrequencyChange(freq: string) {
    updateField("frequency", freq);
    const option = FREQUENCY_OPTIONS.find((o) => o.value === freq);
    if (option && option.times > 0) {
      const times = DEFAULT_TIMES[option.times] || ["09:00"];
      updateField(
        "schedules",
        times.map((t) => ({ time: t, days: [] }))
      );
    }
  }

  function addScheduleTime() {
    setForm((prev) => ({
      ...prev,
      schedules: [...prev.schedules, { time: "12:00", days: [] }],
    }));
  }

  function removeScheduleTime(index: number) {
    setForm((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((_, i) => i !== index),
    }));
  }

  function updateScheduleTime(index: number, time: string) {
    setForm((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s, i) =>
        i === index ? { ...s, time } : s
      ),
    }));
  }

  function toggleScheduleDay(index: number, day: number) {
    setForm((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s, i) => {
        if (i !== index) return s;
        const days = s.days.includes(day)
          ? s.days.filter((d) => d !== day)
          : [...s.days, day];
        return { ...s, days };
      }),
    }));
  }

  function toggleInstructionPreset(preset: string) {
    const current = form.instructions;
    if (current.includes(preset)) {
      updateField(
        "instructions",
        current
          .split(", ")
          .filter((s) => s !== preset)
          .join(", ")
      );
    } else {
      updateField(
        "instructions",
        current ? `${current}, ${preset}` : preset
      );
    }
  }

  // ─── Validation ───

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (!form.name.trim()) newErrors.name = "Medicine name is required";
    if (!form.dosage.trim()) newErrors.dosage = "Dosage is required";
    if (!form.type) newErrors.type = "Medicine type is required";
    if (!form.startDate) newErrors.startDate = "Start date is required";

    if (
      !form.isOngoing &&
      form.endDate &&
      new Date(form.endDate) < new Date(form.startDate)
    ) {
      newErrors.endDate = "End date cannot be before start date";
    }

    if (form.schedules.length === 0) {
      newErrors.schedules = "At least one reminder time is required";
    }

    const hasInvalidTime = form.schedules.some(
      (s) => !s.time || !/^\d{2}:\d{2}$/.test(s.time)
    );
    if (hasInvalidTime) {
      newErrors.schedules = "Please set a valid time for each reminder";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  // ─── Submit ───

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError("");

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        dosage: form.dosage.trim(),
        frequency: form.frequency,
        instructions: form.instructions.trim() || null,
        startDate: form.startDate,
        endDate: form.isOngoing ? null : form.endDate || null,
        isActive: true,
        schedules: form.schedules.map((s) => ({
          reminderTime: s.time,
          daysOfWeek: s.days.length > 0 ? s.days : null, // null = every day
        })),
      };

      const url = isEditing
        ? `/api/medicines/${medicineId}`
        : "/api/medicines";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setServerError(data.error || "Something went wrong");
        return;
      }

      router.push("/patient/medicines");
      router.refresh();
    } catch {
      setServerError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // ─── Render ───

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in">
      {serverError && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive-50 border border-destructive-200 text-destructive-700">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{serverError}</p>
        </div>
      )}

      {/* ─── Section A: Medicine Information ─── */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 lg:p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
            <Pill className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Medicine Information
            </h2>
            <p className="text-sm text-slate-500">
              Basic details about the medicine
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {/* Medicine Name */}
          <div>
            <label
              htmlFor="medicine-name"
              className="block text-sm font-semibold text-slate-700 mb-2"
            >
              Medicine Name *
            </label>
            <input
              id="medicine-name"
              type="text"
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g., Paracetamol"
              className={fieldClass(errors.name)}
              disabled={isSubmitting}
            />
            {errors.name && <FieldError message={errors.name} />}
          </div>

          {/* Medicine Type */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Medicine Type *
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {typeOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateField("type", opt.value as MedicineType)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all min-h-[72px] justify-center ${
                    form.type === opt.value
                      ? "border-primary-500 bg-primary-50"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <MedicineTypeIcon
                    type={opt.value as MedicineType}
                    size="sm"
                    showBackground={false}
                  />
                  <span className="text-xs font-medium text-slate-700">
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
            {errors.type && <FieldError message={errors.type} />}
          </div>

          {/* Dosage */}
          <div>
            <label
              htmlFor="medicine-dosage"
              className="block text-sm font-semibold text-slate-700 mb-2"
            >
              Dosage *
            </label>
            <input
              id="medicine-dosage"
              type="text"
              value={form.dosage}
              onChange={(e) => updateField("dosage", e.target.value)}
              placeholder="e.g., 500mg, 1 tablet, 5ml"
              className={fieldClass(errors.dosage)}
              disabled={isSubmitting}
            />
            {errors.dosage && <FieldError message={errors.dosage} />}
          </div>
        </div>
      </section>

      {/* ─── Section B: Schedule ─── */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 lg:p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-secondary-50 flex items-center justify-center">
            <Clock className="w-5 h-5 text-secondary-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Schedule</h2>
            <p className="text-sm text-slate-500">
              When should you take this medicine?
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {/* Frequency */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Frequency *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FREQUENCY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleFrequencyChange(opt.value)}
                  className={`py-3 px-4 rounded-xl border-2 text-sm font-medium transition-all ${
                    form.frequency === opt.value
                      ? "border-primary-500 bg-primary-50 text-primary-700"
                      : "border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {opt.value}
                </button>
              ))}
            </div>
          </div>

          {/* Reminder Times */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-slate-700">
                Reminder Times *
              </label>
              {form.frequency === "Custom" && (
                <button
                  type="button"
                  onClick={addScheduleTime}
                  className="text-sm font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1 min-h-0"
                >
                  <Plus className="w-4 h-4" />
                  Add Time
                </button>
              )}
            </div>

            <div className="space-y-3">
              {form.schedules.map((schedule, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 rounded-xl p-4 border border-slate-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="text-xs font-medium text-slate-500 mb-1 block">
                        Time {form.schedules.length > 1 ? `#${idx + 1}` : ""}
                      </label>
                      <input
                        type="time"
                        value={schedule.time}
                        onChange={(e) =>
                          updateScheduleTime(idx, e.target.value)
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        disabled={isSubmitting}
                      />
                    </div>
                    {form.frequency === "Custom" &&
                      form.schedules.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeScheduleTime(idx)}
                          className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-destructive-50 text-slate-400 hover:text-destructive-500 transition-colors mt-5 min-h-0"
                          aria-label="Remove time"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                  </div>

                  {/* Day selector */}
                  <div className="mt-3">
                    <label className="text-xs font-medium text-slate-500 mb-2 block">
                      Days (leave empty for every day)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {DAY_NAMES.map((day, dayIdx) => (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleScheduleDay(idx, dayIdx)}
                          className={`w-10 h-10 rounded-lg text-xs font-semibold transition-all ${
                            schedule.days.includes(dayIdx)
                              ? "bg-primary-600 text-white"
                              : "bg-white border border-slate-200 text-slate-600 hover:border-primary-300"
                          }`}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {errors.schedules && <FieldError message={errors.schedules} />}
          </div>
        </div>
      </section>

      {/* ─── Section C: Duration ─── */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 lg:p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-warning-50 flex items-center justify-center">
            <CalendarDays className="w-5 h-5 text-warning-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Duration</h2>
            <p className="text-sm text-slate-500">
              How long do you need this medicine?
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {/* Start Date */}
          <div>
            <label
              htmlFor="start-date"
              className="block text-sm font-semibold text-slate-700 mb-2"
            >
              Start Date *
            </label>
            <input
              id="start-date"
              type="date"
              value={form.startDate}
              onChange={(e) => updateField("startDate", e.target.value)}
              className={fieldClass(errors.startDate)}
              disabled={isSubmitting}
            />
            {errors.startDate && <FieldError message={errors.startDate} />}
          </div>

          {/* Ongoing toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={form.isOngoing}
              onClick={() => {
                updateField("isOngoing", !form.isOngoing);
                if (!form.isOngoing) updateField("endDate", "");
              }}
              className={`relative w-12 h-7 rounded-full transition-colors ${
                form.isOngoing ? "bg-primary-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${
                  form.isOngoing ? "translate-x-5" : ""
                }`}
              />
            </button>
            <label className="text-sm font-medium text-slate-700">
              Ongoing medicine (no end date)
            </label>
          </div>

          {/* End Date */}
          {!form.isOngoing && (
            <div>
              <label
                htmlFor="end-date"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                End Date
              </label>
              <input
                id="end-date"
                type="date"
                value={form.endDate}
                onChange={(e) => updateField("endDate", e.target.value)}
                min={form.startDate}
                className={fieldClass(errors.endDate)}
                disabled={isSubmitting}
              />
              {errors.endDate && <FieldError message={errors.endDate} />}
            </div>
          )}
        </div>
      </section>

      {/* ─── Section D: Instructions ─── */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 lg:p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
            <FileText className="w-5 h-5 text-slate-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Instructions
            </h2>
            <p className="text-sm text-slate-500">
              Any special instructions for taking this medicine
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Presets */}
          <div className="flex flex-wrap gap-2">
            {INSTRUCTION_OPTIONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => toggleInstructionPreset(preset)}
                className={`px-3.5 py-2 rounded-lg border text-sm font-medium transition-all ${
                  form.instructions.includes(preset)
                    ? "border-primary-500 bg-primary-50 text-primary-700"
                    : "border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                {form.instructions.includes(preset) && (
                  <Check className="w-3.5 h-3.5 inline mr-1.5" />
                )}
                {preset}
              </button>
            ))}
          </div>

          {/* Custom text */}
          <textarea
            value={form.instructions}
            onChange={(e) => updateField("instructions", e.target.value)}
            placeholder="Add any additional instructions..."
            rows={3}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-900 text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
            disabled={isSubmitting}
          />
        </div>
      </section>

      {/* ─── Actions ─── */}
      <div className="flex flex-col-reverse sm:flex-row items-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.back()}
          disabled={isSubmitting}
          className="w-full sm:w-auto py-3.5 px-6 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto py-3.5 px-8 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {isEditing ? "Saving..." : "Adding Medicine..."}
            </>
          ) : (
            <>
              <Check className="w-4 h-4" />
              {isEditing ? "Save Changes" : "Add Medicine"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}

// ─── Helpers ───

function fieldClass(error?: string) {
  return `w-full px-4 py-3.5 rounded-xl border ${
    error
      ? "border-destructive-300 focus:ring-destructive-500"
      : "border-slate-200 focus:ring-primary-500"
  } bg-white text-slate-900 text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-all`;
}

function FieldError({ message }: { message: string }) {
  return (
    <p className="mt-1.5 text-sm text-destructive-600 flex items-center gap-1">
      <AlertCircle className="w-3.5 h-3.5" />
      {message}
    </p>
  );
}
