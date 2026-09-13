"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

interface DailyData {
  date: string;
  taken: number;
  missed: number;
  skipped: number;
  completionRate: number | null;
  total: number;
}

interface AdherenceTrendChartProps {
  data: DailyData[];
  height?: number;
}

function formatDateLabel(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatShortDay(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short" });
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: DailyData;
  }>;
}

function CustomTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;

  return (
    <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-3 text-sm">
      <p className="font-bold text-slate-800 mb-1.5">{formatDateLabel(d.date)}</p>
      <div className="space-y-0.5 text-xs">
        <p className="text-success-700">✓ Taken: {d.taken}</p>
        <p className="text-destructive-700">✗ Missed: {d.missed}</p>
        <p className="text-slate-500">↷ Skipped: {d.skipped}</p>
        <p className="font-bold text-slate-800 pt-1 border-t border-slate-100 mt-1">
          Rate: {d.completionRate !== null ? `${d.completionRate}%` : "–"}
        </p>
      </div>
    </div>
  );
}

export function AdherenceTrendChart({
  data,
  height = 280,
}: AdherenceTrendChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm text-slate-400">
        No data available for this period.
      </div>
    );
  }

  const showShortDay = data.length <= 7;

  return (
    <div>
      {/* Accessible text summary */}
      <p className="sr-only">
        Adherence chart showing daily taken and missed doses over{" "}
        {data.length} days.
      </p>

      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={data}
          margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
          barCategoryGap="20%"
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e2e8f0"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={(v: string) =>
              showShortDay ? formatShortDay(v) : formatDateLabel(v)
            }
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={{ stroke: "#e2e8f0" }}
            tickLine={false}
            interval={data.length > 14 ? Math.floor(data.length / 7) : 0}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar
            dataKey="taken"
            name="Taken"
            fill="#16a34a"
            radius={[4, 4, 0, 0]}
            stackId="doses"
          />
          <Bar
            dataKey="missed"
            name="Missed"
            fill="#dc2626"
            radius={[4, 4, 0, 0]}
            stackId="doses"
          />
          <Bar
            dataKey="skipped"
            name="Skipped"
            fill="#94a3b8"
            radius={[4, 4, 0, 0]}
            stackId="doses"
          />
        </BarChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex items-center justify-center gap-5 mt-3 text-xs font-semibold text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-success-600" />
          Taken
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-destructive-600" />
          Missed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-slate-400" />
          Skipped
        </span>
      </div>
    </div>
  );
}
