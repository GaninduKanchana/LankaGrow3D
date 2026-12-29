import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";

import { AnalyticsCharts } from "@/components/AnalyticsCharts";
import { CropExplorer } from "@/components/CropExplorer";
import { HeroAtlas } from "@/components/HeroAtlas";
import { SeasonTimeline } from "@/components/SeasonTimeline";
import { getCropAnalytics, getDoaOverview } from "@/lib/doa.functions";
import { isCacheValid } from "@/lib/doa-logic";
import type { DoaCropAnalyticsResponse, DoaOverviewResponse } from "@/lib/doa-types";
import { TRANSLATIONS } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import type { SeasonMood } from "@/scene/SriLankaScene";

const CLIENT_CACHE_TTL_MS = 15 * 60 * 1000;
const OVERVIEW_CACHE_KEY = "lankagrow_doa_overview_v1";

function readLocalCache<T extends { fetchedAt: number }>(key: string): T | undefined {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as T;
    if (parsed && isCacheValid(parsed.fetchedAt, CLIENT_CACHE_TTL_MS)) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors in restricted browsers
  }
  return undefined;
}

function writeLocalCache<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export const Route = createFileRoute("/")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { cropId?: number } => {
    const raw = Number(search["cropId"]);
    return Number.isFinite(raw) && raw > 0 ? { cropId: raw } : {};
  },
  head: () => ({
    meta: [
      { title: "LankaGrow 3D — Sri Lanka Agricultural Information System" },
      {
        name: "description",
        content:
          "Interactive 3D Sri Lanka agricultural atlas powered by live Department of Agriculture, Sri Lanka API endpoints.",
      },
      { property: "og:title", content: "LankaGrow 3D — Sri Lanka Agricultural Information System" },
      {
        property: "og:description",
        content:
          "Explore live Sri Lankan crop data, 700+ certified varieties, province extents in 3D, and 16-year Yala & Maha trends.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LankaGrowApp,
});

function LankaGrowApp() {
  const { cropId: searchCropId } = Route.useSearch();
  const queryClient = useQueryClient();
  const fetchOverviewFn = useServerFn(getDoaOverview);
  const fetchAnalyticsFn = useServerFn(getCropAnalytics);

  const [lang, setLang] = useLang();
  const [selectedCropId, setSelectedCropId] = useState<number>(searchCropId ?? 1);
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null);
  const [mood, setMood] = useState<SeasonMood>("yala");
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Sync if the user navigates to /?cropId=... while already mounted
  useEffect(() => {
    if (searchCropId) {
      setSelectedCropId(searchCropId);
      setSelectedProvince(null);
    }
  }, [searchCropId]);

  const t = TRANSLATIONS[lang];

  const overviewQuery = useQuery<DoaOverviewResponse>({
    queryKey: ["doa-overview"],
    staleTime: CLIENT_CACHE_TTL_MS,
    queryFn: async () => {
      const cached = readLocalCache<DoaOverviewResponse>(OVERVIEW_CACHE_KEY);
      if (cached && cached.ok && cached.crops.length > 0) {
        return { ...cached, fromCache: true };
      }
      const res = await fetchOverviewFn({ data: { forceRefresh: false } });
      if (res.ok && !res.error && res.crops.length > 0) {
        writeLocalCache(OVERVIEW_CACHE_KEY, res);
      }
      return res;
    },
  });

  const analyticsCacheKey = `lankagrow_doa_crop_${selectedCropId}_2025_v1`;
  const analyticsQuery = useQuery<DoaCropAnalyticsResponse>({
    queryKey: ["doa-analytics", selectedCropId, 2025],
    staleTime: CLIENT_CACHE_TTL_MS,
    queryFn: async () => {
      const cached = readLocalCache<DoaCropAnalyticsResponse>(analyticsCacheKey);
      if (cached && cached.ok) {
        return { ...cached, fromCache: true };
      }
      const res = await fetchAnalyticsFn({
        data: { cropId: selectedCropId, year: 2025, forceRefresh: false },
      });
      if (res.ok && !res.error) {
        writeLocalCache(analyticsCacheKey, res);
      }
      return res;
    },
  });

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [freshOverview, freshAnalytics] = await Promise.all([
        fetchOverviewFn({ data: { forceRefresh: true } }),
        fetchAnalyticsFn({ data: { cropId: selectedCropId, year: 2025, forceRefresh: true } }),
      ]);
      if (freshOverview.ok) {
        writeLocalCache(OVERVIEW_CACHE_KEY, freshOverview);
        queryClient.setQueryData(["doa-overview"], freshOverview);
      }
      if (freshAnalytics.ok) {
        writeLocalCache(analyticsCacheKey, freshAnalytics);
        queryClient.setQueryData(["doa-analytics", selectedCropId, 2025], freshAnalytics);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [analyticsCacheKey, fetchAnalyticsFn, fetchOverviewFn, queryClient, selectedCropId]);

  const overview = overviewQuery.data;
  const analytics = analyticsQuery.data;
  const crops = overview?.crops ?? [];
  const activeCropName = crops.find((c) => c.id === selectedCropId)?.description ?? "Paddy";

  const loadError =
    overviewQuery.isError || analyticsQuery.isError
      ? t.errorDesc
      : (overview?.error ?? analytics?.error);

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <HeroAtlas
        t={t}
        lang={lang}
        onChangeLang={setLang}
        crops={crops}
        selectedCropId={selectedCropId}
        onSelectCrop={setSelectedCropId}
        provinceSummary={analytics?.provinceSummary ?? []}
        selectedProvince={selectedProvince}
        onSelectProvince={setSelectedProvince}
        mood={mood}
        onChangeMood={setMood}
        autoRotate={autoRotate}
        onToggleAutoRotate={() => setAutoRotate((v) => !v)}
        fromCache={Boolean(overview?.fromCache || analytics?.fromCache)}
        isRefreshing={isRefreshing || overviewQuery.isFetching || analyticsQuery.isFetching}
        onRefresh={handleRefresh}
        totalCrops={crops.length}
        totalVarieties={overview?.varieties.length ?? 0}
        totalSeasons={overview?.seasons.length ?? 0}
      />

      {/* Friendly Loading Banner */}
      {overviewQuery.isLoading && (
        <div className="mx-auto max-w-4xl px-4 py-12 text-center">
          <div className="inline-flex items-center gap-3 rounded-2xl border bg-card px-6 py-4 shadow-sm">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">{t.loadingTitle}</p>
              <p className="text-xs text-muted-foreground">{t.loadingDesc}</p>
            </div>
          </div>
        </div>
      )}

      {/* Fixed so it is visible without scrolling past the hero */}
      {loadError && (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-destructive/40 bg-card p-4 shadow-lg"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">{t.errorTitle}</p>
            <p className="text-xs text-muted-foreground">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {t.retry}
          </button>
        </div>
      )}

      <AnalyticsCharts
        t={t}
        cropName={activeCropName}
        historical={analytics?.historical ?? []}
        districts={analytics?.districtComparison ?? []}
        isLoading={analyticsQuery.isLoading}
      />

      <CropExplorer
        t={t}
        crops={crops}
        categories={overview?.categories ?? []}
        varieties={overview?.varieties ?? []}
        selectedCropId={selectedCropId}
        onProjectTo3D={setSelectedCropId}
      />

      <SeasonTimeline t={t} seasons={overview?.seasons ?? []} />
    </div>
  );
}
