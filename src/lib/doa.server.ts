import { isCacheValid, normalizeProvinceName } from "./doa-logic";
import type {
  AgriSeason,
  CropCategory,
  CropItem,
  CropVariety,
  DistrictComparison,
  DoaCropAnalyticsResponse,
  DoaOverviewResponse,
  HistoricalYear,
  ProvinceItem,
  ProvinceSummary,
} from "./doa-types";

const DEFAULT_BASE_URL = "http://data.doa.gov.lk";
const CACHE_TTL_MS = 15 * 60 * 1000;

interface CacheEntry<T> {
  value: T;
  fetchedAt: number;
}

let overviewCache: CacheEntry<Omit<DoaOverviewResponse, "fromCache">> | null = null;
const analyticsCache = new Map<string, CacheEntry<Omit<DoaCropAnalyticsResponse, "fromCache">>>();

function getApiConfig(): { baseUrl: string; headers: Record<string, string> } {
  const rawBase = process.env["DOA_API_BASE_URL"]?.trim();
  const baseUrl = rawBase && rawBase.length > 0 ? rawBase.replace(/\/$/, "") : DEFAULT_BASE_URL;
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "LankaGrow3D/1.0",
  };
  const apiKey = process.env["DOA_API_KEY"]?.trim();
  if (apiKey) {
    headers["x-api-key"] = apiKey;
  }
  return { baseUrl, headers };
}

async function fetchDoaPayload<T>(path: string, attempts = 2): Promise<T[]> {
  const { baseUrl, headers } = getApiConfig();
  let lastError: unknown;
  for (let i = 0; i < attempts; i += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18_000);
    try {
      const res = await fetch(`${baseUrl}${path}`, { headers, signal: controller.signal });
      if (!res.ok) {
        throw new Error(`DOA endpoint failed (${res.status})`);
      }
      const json = (await res.json()) as { payloadDto?: T[]; payload?: T[] };
      if (Array.isArray(json.payloadDto)) return json.payloadDto;
      if (Array.isArray(json.payload)) return json.payload;
      return [];
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("DOA request failed");
}

function mapCrop(raw: Record<string, unknown>): CropItem {
  const sub = raw["cropSubCategoryDTO"] as Record<string, unknown> | undefined;
  const cat = sub?.["cropCategoryDTO"] as Record<string, unknown> | undefined;
  const soil = raw["soilTypeDTO"] as Record<string, unknown> | undefined;
  const rawPests = Array.isArray(raw["cropPestDTOList"]) ? raw["cropPestDTOList"] : [];

  return {
    id: Number(raw["id"] ?? 0),
    cropId: String(raw["cropId"] ?? ""),
    description: String(raw["description"] ?? "Unknown Crop").trim(),
    cropType: String(raw["cropType"] ?? "SEASONAL").trim(),
    scientificName: String(raw["scientificName"] ?? "").trim(),
    family: String(raw["family"] ?? "").trim(),
    optimumTemperature: raw["optimumTemperature"] ? String(raw["optimumTemperature"]).trim() : null,
    annualRainfall: raw["annualRainfall"] ? String(raw["annualRainfall"]).trim() : null,
    altitude: raw["altitude"] ? String(raw["altitude"]).trim() : null,
    suitableCultivationAreas: raw["suitableCultivationAreas"]
      ? String(raw["suitableCultivationAreas"]).trim()
      : null,
    soilCharacteristics: raw["soilCharacteristics"]
      ? String(raw["soilCharacteristics"]).trim()
      : null,
    soilPhRange: raw["soilPhRange"] ? String(raw["soilPhRange"]).trim() : null,
    soilType: soil?.["description"] ? String(soil["description"]).trim() : null,
    nurseryEstablishmentPeriod: raw["nurseryEstablishmentPeriod"]
      ? String(raw["nurseryEstablishmentPeriod"]).trim()
      : null,
    harvesting: raw["harvesting"] ? String(raw["harvesting"]).trim() : null,
    categoryId: cat?.["id"] != null ? Number(cat["id"]) : null,
    categoryName: cat?.["description"] ? String(cat["description"]).trim() : "General",
    subCategoryName: sub?.["description"] ? String(sub["description"]).trim() : "",
    pests: rawPests
      .map((p) => {
        const pest = p as Record<string, unknown>;
        return {
          id: Number(pest["id"] ?? 0),
          pestName: String(pest["pestName"] ?? "").trim(),
          scientificName: String(pest["scientificName"] ?? "").trim(),
        };
      })
      .filter((p) => p.pestName.length > 0),
  };
}

export async function fetchOverviewServer(forceRefresh = false): Promise<DoaOverviewResponse> {
  if (!forceRefresh && overviewCache && isCacheValid(overviewCache.fetchedAt, CACHE_TTL_MS)) {
    return { ...overviewCache.value, fromCache: true };
  }

  try {
    const results = await Promise.allSettled([
      fetchDoaPayload<Record<string, unknown>>("/cropix/api/v1/crop-details/crops?page=0&size=200"),
      fetchDoaPayload<CropCategory>("/cropix/api/v1/crop-details/crop-categories"),
      fetchDoaPayload<CropVariety>("/cropix/api/v1/crop-details/crop-varieties/all-crop-varieties"),
      fetchDoaPayload<ProvinceItem>("/cropix/api/v1/admin-divisions/provinces"),
      fetchDoaPayload<AgriSeason>("/cropix/api/v1/geo-data/agriculture-seasons/all-seasons"),
    ]);
    const [cropsRes, catsRes, varsRes, provsRes, seasonsRes] = results;
    const anyFulfilled = results.some((r) => r.status === "fulfilled");
    if (!anyFulfilled) {
      throw new Error("All DOA overview endpoints failed");
    }
    const rawCrops = cropsRes.status === "fulfilled" ? cropsRes.value : [];
    const rawCategories = catsRes.status === "fulfilled" ? catsRes.value : [];
    const rawVarieties = varsRes.status === "fulfilled" ? varsRes.value : [];
    const rawProvinces = provsRes.status === "fulfilled" ? provsRes.value : [];
    const rawSeasons = seasonsRes.status === "fulfilled" ? seasonsRes.value : [];

    const failed = results.some((r) => r.status === "rejected");
    if (failed && overviewCache) return { ...overviewCache.value, fromCache: true };
    const fetchedAt = Date.now();
    const payload: Omit<DoaOverviewResponse, "fromCache"> = {
      ok: true,
      error: failed ? "Some Department of Agriculture data could not be loaded." : null,
      fetchedAt,
      crops: rawCrops.map(mapCrop),
      categories: rawCategories.map((c) => ({
        id: Number(c.id),
        categoryId: String(c.categoryId ?? ""),
        description: String(c.description ?? "").trim(),
      })),
      varieties: rawVarieties.map((v) => ({
        cropName: String(v.cropName ?? "").trim(),
        cropId: String(v.cropId ?? "").trim(),
        cropType: String(v.cropType ?? "").trim(),
        cropVariety: String(v.cropVariety ?? "").trim(),
        description: v.description ? String(v.description).trim() : null,
      })),
      provinces: rawProvinces.map((p) => ({
        id: Number(p.id),
        name: normalizeProvinceName(String(p.name ?? "")),
        code: String(p.code ?? ""),
      })),
      seasons: rawSeasons
        .map((s) => ({
          id: Number(s.id),
          code: String(s.code ?? ""),
          year: Number(s.year ?? 0),
          month: Number(s.month ?? 0),
          seasonName: String(s.seasonName ?? "").trim(),
          startDate: s.startDate ? String(s.startDate) : null,
          endDate: s.endDate ? String(s.endDate) : null,
        }))
        .sort((a, b) => b.year - a.year || b.month - a.month),
    };

    if (!failed) overviewCache = { value: payload, fetchedAt };
    return { ...payload, fromCache: false };
  } catch (err) {
    console.error("[DOA overview]", err);
    if (overviewCache) {
      return { ...overviewCache.value, fromCache: true };
    }
    return {
      ok: false,
      error: "Unable to connect to the Department of Agriculture data service right now.",
      fromCache: false,
      fetchedAt: Date.now(),
      crops: [],
      categories: [],
      varieties: [],
      provinces: [],
      seasons: [],
    };
  }
}

export async function fetchCropAnalyticsServer(
  cropId: number,
  year: number,
  forceRefresh = false,
): Promise<DoaCropAnalyticsResponse> {
  const key = `${cropId}:${year}`;
  const cached = analyticsCache.get(key);
  if (!forceRefresh && cached && isCacheValid(cached.fetchedAt, CACHE_TTL_MS)) {
    return { ...cached.value, fromCache: true };
  }

  try {
    const results = await Promise.allSettled([
      fetchDoaPayload<ProvinceSummary>(
        `/cropix/api/v1/historical-district-crop-cultivations/province-crop-summary/${cropId}`,
      ),
      fetchDoaPayload<{ year: string; district: string; yalaTotal: number; mahaTotal: number }>(
        `/cropix/api/v1/historical-district-crop-cultivations/district-comparison-cultivation-per-year/cropId/${cropId}/year/${year}`,
      ),
      fetchDoaPayload<HistoricalYear>(
        `/cropix/api/v1/historical/crop-cultivations/cropId/${cropId}`,
      ),
    ]);
    const [provRes, distRes, histRes] = results;
    if (!results.some((r) => r.status === "fulfilled")) {
      throw new Error("All DOA analytics endpoints failed");
    }
    const rawProvince = provRes.status === "fulfilled" ? provRes.value : [];
    const rawDistricts = distRes.status === "fulfilled" ? distRes.value : [];
    const rawHistory = histRes.status === "fulfilled" ? histRes.value : [];

    const failed = results.some((r) => r.status === "rejected");
    if (failed && cached) return { ...cached.value, fromCache: true };
    const fetchedAt = Date.now();
    const payload: Omit<DoaCropAnalyticsResponse, "fromCache"> = {
      ok: true,
      error: failed ? "Some cultivation data could not be loaded." : null,
      fetchedAt,
      cropId,
      year,
      provinceSummary: rawProvince.map((p) => ({
        year: String(p.year ?? year),
        province: normalizeProvinceName(String(p.province ?? "")),
        total: Math.max(0, Number(p.total ?? 0)),
      })),
      districtComparison: rawDistricts.map((d) => {
        const yalaTotal = Math.max(0, Number(d.yalaTotal ?? 0));
        const mahaTotal = Math.max(0, Number(d.mahaTotal ?? 0));
        return {
          year: String(d.year ?? year),
          district: String(d.district ?? "").trim(),
          yalaTotal,
          mahaTotal,
          combinedTotal: yalaTotal + mahaTotal,
        };
      }),
      historical: rawHistory.map((h) => ({
        id: Number(h.id ?? 0),
        seasonName: String(h.seasonName ?? ""),
        cropName: String(h.cropName ?? "").trim(),
        year: Number(h.year ?? 0),
        april: Number(h.april ?? 0),
        may: Number(h.may ?? 0),
        june: Number(h.june ?? 0),
        july: Number(h.july ?? 0),
        august: Number(h.august ?? 0),
        september: Number(h.september ?? 0),
        october: Number(h.october ?? 0),
        november: Number(h.november ?? 0),
        december: Number(h.december ?? 0),
        january: Number(h.january ?? 0),
        february: Number(h.february ?? 0),
        march: Number(h.march ?? 0),
      })),
    };

    if (!failed) analyticsCache.set(key, { value: payload, fetchedAt });
    return { ...payload, fromCache: false };
  } catch (err) {
    console.error("[DOA analytics]", err);
    if (cached) {
      return { ...cached.value, fromCache: true };
    }
    return {
      ok: false,
      error: "Unable to load cultivation analytics for this crop right now.",
      fromCache: false,
      fetchedAt: Date.now(),
      cropId,
      year,
      provinceSummary: [],
      districtComparison: [],
      historical: [],
    };
  }
}
