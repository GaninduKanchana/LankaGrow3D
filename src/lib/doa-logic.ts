import type { CropItem, CropVariety, DistrictComparison, HistoricalYear } from "./doa-types";

export type CropSortKey = "name-asc" | "name-desc" | "varieties-desc";
export type DistrictSortKey = "total-desc" | "yala-desc" | "maha-desc" | "name-asc";

export interface CropFilterOptions {
  query: string;
  categoryId: number | null;
  cropType: string;
  sortBy: CropSortKey;
  varietyCountByCropId: Record<string, number>;
}

export interface DistrictFilterOptions {
  query: string;
  sortBy: DistrictSortKey;
}

export interface YearlySeasonPoint {
  seasonName: string;
  year: number;
  yala: number;
  maha: number;
  total: number;
}

export interface MonthlyAveragePoint {
  month: string;
  season: "Yala" | "Maha";
  average: number;
}

export function normalizeProvinceName(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (/^north[\s-]*western$/i.test(trimmed)) return "North-Western";
  if (/^north[\s-]*central$/i.test(trimmed)) return "North-Central";
  return trimmed;
}

export function countVarietiesByCrop(varieties: CropVariety[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const v of varieties) {
    const key = v.cropId.trim();
    if (!key) continue;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function filterAndSortCrops(crops: CropItem[], options: CropFilterOptions): CropItem[] {
  const q = options.query.trim().toLowerCase();
  const filtered = crops.filter((crop) => {
    if (options.categoryId !== null && crop.categoryId !== options.categoryId) {
      return false;
    }
    if (options.cropType && crop.cropType.toUpperCase() !== options.cropType.toUpperCase()) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      crop.description,
      crop.scientificName,
      crop.categoryName,
      crop.subCategoryName,
      crop.soilType ?? "",
      crop.suitableCultivationAreas ?? "",
      crop.family,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (options.sortBy === "name-desc") {
      return b.description.localeCompare(a.description);
    }
    if (options.sortBy === "varieties-desc") {
      const diff =
        (options.varietyCountByCropId[b.cropId] ?? 0) -
        (options.varietyCountByCropId[a.cropId] ?? 0);
      return diff !== 0 ? diff : a.description.localeCompare(b.description);
    }
    return a.description.localeCompare(b.description);
  });
  return sorted;
}

export function filterAndSortDistricts(
  districts: DistrictComparison[],
  options: DistrictFilterOptions,
): DistrictComparison[] {
  const q = options.query.trim().toLowerCase();
  const filtered = q
    ? districts.filter((d) => d.district.toLowerCase().includes(q))
    : [...districts];

  filtered.sort((a, b) => {
    if (options.sortBy === "yala-desc") return b.yalaTotal - a.yalaTotal;
    if (options.sortBy === "maha-desc") return b.mahaTotal - a.mahaTotal;
    if (options.sortBy === "name-asc") return a.district.localeCompare(b.district);
    return b.combinedTotal - a.combinedTotal;
  });
  return filtered;
}

export function aggregateYearlyHistory(history: HistoricalYear[]): YearlySeasonPoint[] {
  return [...history]
    .sort((a, b) => a.year - b.year)
    .map((h) => {
      const yala = Math.round(h.april + h.may + h.june + h.july + h.august + h.september);
      const maha = Math.round(
        h.october + h.november + h.december + h.january + h.february + h.march,
      );
      return {
        seasonName: h.seasonName,
        year: h.year,
        yala,
        maha,
        total: yala + maha,
      };
    });
}

const MONTHS: Array<{ key: keyof HistoricalYear; label: string; season: "Yala" | "Maha" }> = [
  { key: "april", label: "Apr", season: "Yala" },
  { key: "may", label: "May", season: "Yala" },
  { key: "june", label: "Jun", season: "Yala" },
  { key: "july", label: "Jul", season: "Yala" },
  { key: "august", label: "Aug", season: "Yala" },
  { key: "september", label: "Sep", season: "Yala" },
  { key: "october", label: "Oct", season: "Maha" },
  { key: "november", label: "Nov", season: "Maha" },
  { key: "december", label: "Dec", season: "Maha" },
  { key: "january", label: "Jan", season: "Maha" },
  { key: "february", label: "Feb", season: "Maha" },
  { key: "march", label: "Mar", season: "Maha" },
];

export function buildMonthlyCalendar(history: HistoricalYear[]): MonthlyAveragePoint[] {
  if (history.length === 0) return [];
  return MONTHS.map(({ key, label, season }) => {
    const sum = history.reduce((acc, row) => acc + Number(row[key] ?? 0), 0);
    return {
      month: label,
      season,
      average: Math.round(sum / history.length),
    };
  });
}

export function isCacheValid(fetchedAt: number, ttlMs: number, now = Date.now()): boolean {
  if (!Number.isFinite(fetchedAt) || fetchedAt <= 0 || ttlMs <= 0) return false;
  return now - fetchedAt < ttlMs;
}

export function formatHectares(value: number): string {
  if (!Number.isFinite(value)) return "0";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}k`;
  return Math.round(value).toLocaleString("en-US");
}
