"use client";

import { useState } from "react";
import { Calendar, ChevronDown } from "lucide-react";

interface DateRangeSelectorProps {
  activeRange: string;
  rangeLabel: string;
  onRangeChange: (range: string, startDate?: string, endDate?: string) => void;
}

const PRESETS = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "this_week", label: "This Week" },
  { value: "this_month", label: "This Month" },
] as const;

export function DateRangeSelector({
  activeRange,
  rangeLabel,
  onRangeChange,
}: DateRangeSelectorProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const today = new Date().toISOString().split("T")[0];

  function handlePreset(value: string) {
    onRangeChange(value);
    setShowDropdown(false);
    setShowCustom(false);
  }

  function handleCustomApply() {
    if (customStart && customEnd) {
      onRangeChange("custom", customStart, customEnd);
      setShowDropdown(false);
      setShowCustom(false);
    }
  }

  const activeLabel =
    PRESETS.find((p) => p.value === activeRange)?.label || "Custom Range";

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-primary-300 transition-colors text-sm font-semibold text-slate-700 shadow-sm"
      >
        <Calendar className="w-4 h-4 text-primary-600" />
        <span>{activeLabel}</span>
        <ChevronDown className="w-4 h-4 text-slate-400" />
      </button>

      {/* Range label below */}
      {rangeLabel && (
        <p className="text-xs text-slate-500 mt-1.5 pl-1">{rangeLabel}</p>
      )}

      {showDropdown && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setShowDropdown(false);
              setShowCustom(false);
            }}
          />
          <div className="absolute left-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-lg border border-slate-200 z-50 overflow-hidden animate-fade-in">
            <div className="p-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => handlePreset(preset.value)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    activeRange === preset.value
                      ? "bg-primary-50 text-primary-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {preset.label}
                </button>
              ))}

              <button
                onClick={() => setShowCustom(!showCustom)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  activeRange === "custom"
                    ? "bg-primary-50 text-primary-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                Custom Range
              </button>
            </div>

            {showCustom && (
              <div className="p-4 border-t border-slate-100 space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={customStart}
                    max={today}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={customEnd}
                    max={today}
                    min={customStart || undefined}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <button
                  onClick={handleCustomApply}
                  disabled={!customStart || !customEnd}
                  className="w-full py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
