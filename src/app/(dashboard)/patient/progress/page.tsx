"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  CheckCircle2,
  XCircle,
  SkipForward,
  Flame,
  Trophy,
  AlertTriangle,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";
import { DateRangeSelector } from "@/components/analytics/date-range-selector";
import { AdherenceTrendChart } from "@/components/analytics/adherence-trend-chart";
import { AdherenceCalendar } from "@/components/analytics/adherence-calendar";
import { MedicinePerformanceList } from "@/components/analytics/medicine-performance-list";

interface AnalyticsData {
  range: {
    type: string;
    startDate: string;
    endDate: string;
    label: string;
  };
  summary: {
    taken: number;
    missed: number;
    skipped: number;
    pending: number;
    completionRate: number | null;
    totalFinalized: number;
  };
  daily: Array<{
    date: string;
    taken: number;
    missed: number;
    skipped: number;
    pending: number;
    total: number;
    completionRate: number | null;
  }>;
  perMedicine: Array<{
    id: string;
    name: string;
    type: string;
    dosage: string;
    taken: number;
    missed: number;
    skipped: number;
    total: number;
    completionRate: number | null;
  }>;
  mostMissed: {
    id: string;
    name: string;
    type: string;
    dosage: string;
    missedCount: number;
  } | null;
  streaks: {
    current: number;
    longest: number;
  };
  calendar: Array<{
    date: string;
    level: 0 | 1 | 2 | 3 | 4;
    taken: number;
    missed: number;
    skipped: number;
    total: number;
    completionRate: number | null;
  }>;
}

export default function ProgressPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeRange, setActiveRange] = useState("7d");

  const fetchAnalytics = useCallback(
    async (range: string, startDate?: string, endDate?: string) => {
      try {
        setLoading(true);
        setError(null);

        let url = `/api/analytics/adherence?range=${range}`;
        if (range === "custom" && startDate && endDate) {
          url += `&startDate=${startDate}&endDate=${endDate}`;
        }

        const res = await fetch(url);
        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(json.error || "Failed to load analytics");
        }

        setData(json.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load analytics");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchAnalytics(activeRange);
  }, [fetchAnalytics, activeRange]);

  function handleRangeChange(
    range: string,
    startDate?: string,
    endDate?: string
  ) {
    setActiveRange(range);
    fetchAnalytics(range, startDate, endDate);
  }

  const hasData =
    data && data.summary.totalFinalized > 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <PageHeader
          title="Your Progress"
          description="See how consistently you're keeping up with your medicine schedule."
          icon={TrendingUp}
        />
        <div className="shrink-0">
          <DateRangeSelector
            activeRange={activeRange}
            rangeLabel={data?.range.label || ""}
            onRangeChange={handleRangeChange}
          />
        </div>
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={AlertTriangle}
            title="Could not load analytics"
            description={error}
            action={
              <button
                onClick={() => fetchAnalytics(activeRange)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-all"
              >
                Try Again
              </button>
            }
          />
        </div>
      ) : !hasData ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={TrendingUp}
            title="No medicine history yet"
            description="Once you start recording doses, your progress will appear here. Add medicines and keep up with your schedule to track your adherence."
          />
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard
              label="Completion Rate"
              value={
                data!.summary.completionRate !== null
                  ? `${data!.summary.completionRate}%`
                  : "–"
              }
              icon={TrendingUp}
              color="primary"
            />
            <StatCard
              label="Doses Taken"
              value={data!.summary.taken}
              icon={CheckCircle2}
              color="secondary"
            />
            <StatCard
              label="Doses Missed"
              value={data!.summary.missed}
              icon={XCircle}
              color="destructive"
            />
            <StatCard
              label="Current Streak"
              value={`${data!.streaks.current} day${data!.streaks.current !== 1 ? "s" : ""}`}
              icon={Flame}
              color="warning"
            />
          </div>

          {/* Streak & Skipped Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Longest Streak */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-warning-50 flex items-center justify-center shrink-0">
                <Trophy className="w-7 h-7 text-warning-600" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Longest Streak
                </p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {data!.streaks.longest} day
                  {data!.streaks.longest !== 1 ? "s" : ""}
                </p>
                <p className="text-xs text-slate-500">
                  Your best consecutive run
                </p>
              </div>
            </div>

            {/* Skipped */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center shrink-0">
                <SkipForward className="w-7 h-7 text-slate-500" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Skipped Doses
                </p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {data!.summary.skipped}
                </p>
                <p className="text-xs text-slate-500">
                  Not counted in completion rate
                </p>
              </div>
            </div>
          </div>

          {/* Adherence Trend */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-800">
                Daily Adherence
              </h2>
              <p className="text-xs text-slate-500 font-semibold">
                {data!.range.label}
              </p>
            </div>

            {/* Accessible text summary */}
            <p className="text-sm text-slate-600 mb-4">
              {data!.summary.completionRate !== null
                ? `You completed ${data!.summary.completionRate}% of your scheduled doses during this period.`
                : "Not enough finalized data to calculate a rate."}
            </p>

            <AdherenceTrendChart data={data!.daily} />
          </div>

          {/* Calendar Heatmap */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-800 mb-4">
              Adherence Calendar
            </h2>
            <p className="text-sm text-slate-500 mb-4">
              Tap any day to see detailed dose breakdown.
            </p>

            <AdherenceCalendar data={data!.calendar} />
          </div>

          {/* Most Missed + Medicine Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Most Missed Card */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm h-full">
                <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                  Most Frequently Missed
                </h2>
                {data!.mostMissed ? (
                  <div className="text-center space-y-3 py-4">
                    <div className="w-16 h-16 rounded-2xl bg-destructive-50 flex items-center justify-center mx-auto">
                      <XCircle className="w-8 h-8 text-destructive-500" />
                    </div>
                    <div>
                      <p className="text-lg font-bold text-slate-800">
                        {data!.mostMissed.name}
                      </p>
                      <p className="text-sm text-slate-500">
                        {data!.mostMissed.dosage}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-destructive-600">
                      {data!.mostMissed.missedCount} missed dose
                      {data!.mostMissed.missedCount !== 1 ? "s" : ""}
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 rounded-2xl bg-success-50 flex items-center justify-center mx-auto mb-3">
                      <CheckCircle2 className="w-8 h-8 text-success-500" />
                    </div>
                    <p className="text-sm font-semibold text-success-700">
                      No missed doses in this period!
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Medicine Performance */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                  Medicine Performance
                </h2>
                <MedicinePerformanceList data={data!.perMedicine} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
