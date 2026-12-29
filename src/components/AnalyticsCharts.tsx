import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Search, ArrowUpDown } from "lucide-react";

import {
  aggregateYearlyHistory,
  buildMonthlyCalendar,
  filterAndSortDistricts,
  formatHectares,
  type DistrictSortKey,
} from "@/lib/doa-logic";
import type { DistrictComparison, HistoricalYear } from "@/lib/doa-types";
import type { TranslationSet } from "@/lib/i18n";

interface AnalyticsChartsProps {
  t: TranslationSet;
  cropName: string;
  historical: HistoricalYear[];
  districts: DistrictComparison[];
  isLoading: boolean;
  /** Used inside a page that already has its own section heading */
  compact?: boolean;
}

export function AnalyticsCharts({
  t,
  cropName,
  historical,
  districts,
  isLoading,
  compact = false,
}: AnalyticsChartsProps) {
  const [districtQuery, setDistrictQuery] = useState("");
  const [districtSort, setDistrictSort] = useState<DistrictSortKey>("total-desc");

  const yearlyData = useMemo(() => aggregateYearlyHistory(historical), [historical]);
  const monthlyData = useMemo(() => buildMonthlyCalendar(historical), [historical]);
  const filteredDistricts = useMemo(
    () => filterAndSortDistricts(districts, { query: districtQuery, sortBy: districtSort }),
    [districts, districtQuery, districtSort],
  );

  // Dynamic height so every district bar fits cleanly without overlapping
  const districtChartHeight = Math.max(288, filteredDistricts.length * 32);

  return (
    <section id="analytics" className={compact ? "" : "mx-auto max-w-7xl px-4 py-16 sm:px-6"}>
      {!compact && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {t.trendsHeading}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
              {t.trendsSub}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full bg-secondary px-4 py-1.5 text-sm font-semibold text-secondary-foreground">
            {cropName}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className={`grid gap-6 lg:grid-cols-2 ${compact ? "" : "mt-8"}`}>
          <div className="h-80 animate-pulse rounded-2xl border bg-card/70" />
          <div className="h-80 animate-pulse rounded-2xl border bg-card/70" />
        </div>
      ) : (
        <div className={`grid gap-6 lg:grid-cols-2 ${compact ? "" : "mt-8"}`}>
          {/* Chart 1: 16-Year Yala vs Maha Area Chart */}
          <div className="min-w-0 rounded-2xl border bg-card p-5 shadow-xs">
            <h3 className="text-lg font-semibold text-card-foreground">{t.yearlyChartTitle}</h3>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={yearlyData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="yalaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-chart-2)" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="var(--color-chart-2)" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="mahaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.55} />
                      <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis
                    dataKey="seasonName"
                    tick={{ fontSize: 11 }}
                    stroke="var(--color-muted-foreground)"
                  />
                  <YAxis
                    tickFormatter={(v: number) => formatHectares(v)}
                    tick={{ fontSize: 11 }}
                    stroke="var(--color-muted-foreground)"
                  />
                  <Tooltip
                    formatter={(value: number) =>
                      `${Math.round(value).toLocaleString()} ${t.hectares}`
                    }
                    contentStyle={{
                      backgroundColor: "var(--color-popover)",
                      borderColor: "var(--color-border)",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Area
                    type="monotone"
                    dataKey="maha"
                    name="Maha"
                    stackId="1"
                    stroke="var(--color-chart-1)"
                    strokeWidth={2}
                    fill="url(#mahaFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="yala"
                    name="Yala"
                    stackId="1"
                    stroke="var(--color-chart-2)"
                    strokeWidth={2}
                    fill="url(#yalaFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Monthly Cultivation Rhythm */}
          <div className="min-w-0 rounded-2xl border bg-card p-5 shadow-xs">
            <h3 className="text-lg font-semibold text-card-foreground">{t.monthlyChartTitle}</h3>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11 }}
                    stroke="var(--color-muted-foreground)"
                  />
                  <YAxis
                    tickFormatter={(v: number) => formatHectares(v)}
                    tick={{ fontSize: 11 }}
                    stroke="var(--color-muted-foreground)"
                  />
                  <Tooltip
                    formatter={(value: number) =>
                      `${Math.round(value).toLocaleString()} ${t.hectares}`
                    }
                    contentStyle={{
                      backgroundColor: "var(--color-popover)",
                      borderColor: "var(--color-border)",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="average"
                    name={t.totalExtent}
                    fill="var(--color-chart-3)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* District Yala vs Maha Comparison Table + Bar Chart */}
      <div className="mt-10 rounded-2xl border bg-card p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-xl font-semibold text-card-foreground">
            {t.districtHeading} · {cropName}
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              ({filteredDistricts.length})
            </span>
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={districtQuery}
                onChange={(e) => setDistrictQuery(e.target.value)}
                placeholder={t.searchDistrict}
                className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="relative inline-flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground" />
              <select
                value={districtSort}
                onChange={(e) => setDistrictSort(e.target.value as DistrictSortKey)}
                aria-label="Sort districts"
                className="rounded-xl border border-input bg-background py-2 pl-8 pr-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="total-desc">{t.sortTotal}</option>
                <option value="yala-desc">{t.sortYala}</option>
                <option value="maha-desc">{t.sortMaha}</option>
                <option value="name-asc">{t.sortName}</option>
              </select>
            </div>
          </div>
        </div>

        {filteredDistricts.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t.noDistrictData}</p>
        ) : (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6" style={{ height: `${districtChartHeight}px` }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={filteredDistricts}
                  layout="vertical"
                  margin={{ left: 16, right: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis
                    type="number"
                    tickFormatter={(v: number) => formatHectares(v)}
                    tick={{ fontSize: 11 }}
                    stroke="var(--color-muted-foreground)"
                  />
                  <YAxis
                    type="category"
                    dataKey="district"
                    width={96}
                    tick={{ fontSize: 11 }}
                    stroke="var(--color-muted-foreground)"
                  />
                  <Tooltip
                    formatter={(value: number) =>
                      `${Math.round(value).toLocaleString()} ${t.hectares}`
                    }
                    contentStyle={{
                      backgroundColor: "var(--color-popover)",
                      borderColor: "var(--color-border)",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="yalaTotal" name="Yala" stackId="a" fill="var(--color-chart-2)" />
                  <Bar
                    dataKey="mahaTotal"
                    name="Maha"
                    stackId="a"
                    fill="var(--color-chart-1)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="min-w-0 overflow-x-auto rounded-xl border lg:col-span-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3.5 py-2.5">{t.districtCol}</th>
                    <th className="px-3.5 py-2.5 text-right">{t.yalaCol}</th>
                    <th className="px-3.5 py-2.5 text-right">{t.mahaCol}</th>
                    <th className="px-3.5 py-2.5 text-right">{t.totalCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredDistricts.map((row) => (
                    <tr key={row.district} className="transition hover:bg-muted/50">
                      <td className="px-3.5 py-2 font-medium text-foreground">{row.district}</td>
                      <td className="px-3.5 py-2 text-right tabular-nums text-muted-foreground">
                        {Math.round(row.yalaTotal).toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2 text-right tabular-nums text-muted-foreground">
                        {Math.round(row.mahaTotal).toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2 text-right font-semibold tabular-nums text-primary">
                        {Math.round(row.combinedTotal).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
