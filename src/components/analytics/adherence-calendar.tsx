"use client";

import { useState } from "react";

interface CalendarDay {
  date: string;
  level: 0 | 1 | 2 | 3 | 4;
  taken: number;
  missed: number;
  skipped: number;
  total: number;
  completionRate: number | null;
}

interface AdherenceCalendarProps {
  data: CalendarDay[];
}

const LEVEL_COLORS = [
  "bg-slate-100 border-slate-200", // 0 — no data
  "bg-destructive-100 border-destructive-200", // 1 — low (<50%)
  "bg-warning-100 border-warning-200", // 2 — medium (50–74%)
  "bg-success-100 border-success-200", // 3 — high (75–99%)
  "bg-success-500 border-success-600", // 4 — full (100%)
];

const LEVEL_LABELS = [
  "No data",
  "Low adherence",
  "Medium adherence",
  "High adherence",
  "Full adherence",
];

function formatCalendarDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function AdherenceCalendar({ data }: AdherenceCalendarProps) {
  const [selectedDay, setSelectedDay] = useState<CalendarDay | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-slate-400">
        No calendar data available.
      </div>
    );
  }

  // Group by week for grid layout
  const weeks: CalendarDay[][] = [];
  let currentWeek: CalendarDay[] = [];

  // Add padding for the first week
  if (data.length > 0) {
    const firstDate = new Date(data[0].date + "T00:00:00");
    const startDow = firstDate.getDay();
    for (let i = 0; i < startDow; i++) {
      currentWeek.push({
        date: "",
        level: 0,
        taken: 0,
        missed: 0,
        skipped: 0,
        total: 0,
        completionRate: null,
      });
    }
  }

  for (const day of data) {
    currentWeek.push(day);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  return (
    <div className="space-y-4">
      {/* Calendar grid */}
      <div className="overflow-x-auto -mx-1">
        <div className="min-w-0">
          {/* Day labels */}
          <div className="grid grid-cols-7 gap-1 mb-1 px-1">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div
                key={d}
                className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-wider"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Weeks */}
          <div className="space-y-1 px-1">
            {weeks.map((week, wi) => (
              <div key={wi} className="grid grid-cols-7 gap-1">
                {week.map((day, di) => (
                  <button
                    key={`${wi}-${di}`}
                    onClick={() => day.date && setSelectedDay(day)}
                    disabled={!day.date}
                    className={`aspect-square rounded-lg border text-[10px] font-bold flex items-center justify-center transition-all ${
                      day.date
                        ? `${LEVEL_COLORS[day.level]} hover:ring-2 hover:ring-primary-300 cursor-pointer`
                        : "bg-transparent border-transparent cursor-default"
                    } ${
                      selectedDay?.date === day.date
                        ? "ring-2 ring-primary-500"
                        : ""
                    } ${day.level === 4 ? "text-white" : "text-slate-600"}`}
                    aria-label={
                      day.date
                        ? `${formatCalendarDate(day.date)} — ${day.taken} of ${day.total} doses taken${day.completionRate !== null ? ` — ${day.completionRate}%` : ""}`
                        : undefined
                    }
                  >
                    {day.date
                      ? new Date(day.date + "T00:00:00").getDate()
                      : ""}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-2 text-[10px] font-semibold text-slate-500">
        {LEVEL_LABELS.map((label, i) => (
          <span key={i} className="flex items-center gap-1">
            <span
              className={`w-3 h-3 rounded-sm border ${LEVEL_COLORS[i]}`}
            />
            <span className="hidden sm:inline">{label}</span>
          </span>
        ))}
      </div>

      {/* Selected day details */}
      {selectedDay && selectedDay.date && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-slate-800">
              {formatCalendarDate(selectedDay.date)}
            </h4>
            <button
              onClick={() => setSelectedDay(null)}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Close
            </button>
          </div>

          {selectedDay.total === 0 ? (
            <p className="text-sm text-slate-500">
              No scheduled doses this day.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="text-center p-2 bg-slate-50 rounded-lg">
                <p className="text-lg font-extrabold text-slate-800">
                  {selectedDay.total}
                </p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">
                  Scheduled
                </p>
              </div>
              <div className="text-center p-2 bg-success-50 rounded-lg">
                <p className="text-lg font-extrabold text-success-700">
                  {selectedDay.taken}
                </p>
                <p className="text-[10px] font-bold text-success-500 uppercase">
                  Taken
                </p>
              </div>
              <div className="text-center p-2 bg-destructive-50 rounded-lg">
                <p className="text-lg font-extrabold text-destructive-700">
                  {selectedDay.missed}
                </p>
                <p className="text-[10px] font-bold text-destructive-500 uppercase">
                  Missed
                </p>
              </div>
              <div className="text-center p-2 bg-slate-50 rounded-lg">
                <p className="text-lg font-extrabold text-slate-600">
                  {selectedDay.skipped}
                </p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">
                  Skipped
                </p>
              </div>
            </div>
          )}

          {selectedDay.completionRate !== null && (
            <p className="text-sm font-semibold text-slate-600 mt-3 text-center">
              Completion Rate:{" "}
              <span className="text-primary-700 font-bold">
                {selectedDay.completionRate}%
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
