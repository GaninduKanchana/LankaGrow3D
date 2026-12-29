import { describe, expect, it } from "vitest";

import {
  aggregateYearlyHistory,
  buildMonthlyCalendar,
  countVarietiesByCrop,
  filterAndSortCrops,
  filterAndSortDistricts,
  isCacheValid,
  normalizeProvinceName,
} from "@/lib/doa-logic";
import type { CropItem, CropVariety, DistrictComparison, HistoricalYear } from "@/lib/doa-types";

const SAMPLE_CROPS: CropItem[] = [
  {
    id: 1,
    cropId: "01/01/001",
    description: "Paddy",
    cropType: "ANNUAL",
    scientificName: "Oryza sativa",
    family: "POACEAE",
    optimumTemperature: "19 C to 35 C",
    annualRainfall: null,
    altitude: null,
    suitableCultivationAreas: "Island-wide",
    soilCharacteristics: null,
    soilPhRange: null,
    soilType: "Low Humic Glay",
    nurseryEstablishmentPeriod: "12 to 21 days",
    harvesting: "85% panicle maturity",
    categoryId: 1,
    categoryName: "Paddy",
    subCategoryName: "Paddy",
    pests: [],
  },
  {
    id: 3,
    cropId: "02/01/002",
    description: "Maize",
    cropType: "SEASONAL",
    scientificName: "Zea mays L.",
    family: "POACEAE",
    optimumTemperature: "18-27 C",
    annualRainfall: "600-1000 mm",
    altitude: null,
    suitableCultivationAreas: "DZ & IZ",
    soilCharacteristics: null,
    soilPhRange: "5.8 - 7.0",
    soilType: "Reddish Brown Earth",
    nurseryEstablishmentPeriod: null,
    harvesting: null,
    categoryId: 2,
    categoryName: "Field Crops",
    subCategoryName: "Coarse Grains",
    pests: [],
  },
];

const SAMPLE_VARIETIES: CropVariety[] = [
  {
    cropName: "Paddy",
    cropId: "01/01/001",
    cropType: "Paddy",
    cropVariety: "Bg 360",
    description: null,
  },
  {
    cropName: "Paddy",
    cropId: "01/01/001",
    cropType: "Paddy",
    cropVariety: "At 311",
    description: null,
  },
  {
    cropName: "Maize",
    cropId: "02/01/002",
    cropType: "Maize",
    cropVariety: "Bhadra",
    description: null,
  },
];

describe("DOA agriculture logic", () => {
  it("normalizes leading whitespace on province names returned by DOA API", () => {
    expect(normalizeProvinceName(" North-Western")).toBe("North-Western");
    expect(normalizeProvinceName("North-Central ")).toBe("North-Central");
    expect(normalizeProvinceName("Eastern")).toBe("Eastern");
  });

  it("filters by query, category, and cropType and sorts by certified variety count", () => {
    const counts = countVarietiesByCrop(SAMPLE_VARIETIES);
    expect(counts["01/01/001"]).toBe(2);

    const byVariety = filterAndSortCrops(SAMPLE_CROPS, {
      query: "",
      categoryId: null,
      cropType: "",
      sortBy: "varieties-desc",
      varietyCountByCropId: counts,
    });
    expect(byVariety[0]?.description).toBe("Paddy");

    const bySearch = filterAndSortCrops(SAMPLE_CROPS, {
      query: "zea mays",
      categoryId: 2,
      cropType: "SEASONAL",
      sortBy: "name-asc",
      varietyCountByCropId: counts,
    });
    expect(bySearch).toHaveLength(1);
    expect(bySearch[0]?.description).toBe("Maize");
  });

  it("aggregates Yala (Apr-Sep) and Maha (Oct-Mar) totals and monthly averages", () => {
    const history: HistoricalYear[] = [
      {
        id: 1,
        seasonName: "2024/25",
        cropName: "Paddy",
        year: 2024,
        april: 100,
        may: 200,
        june: 50,
        july: 0,
        august: 0,
        september: 0,
        october: 300,
        november: 400,
        december: 100,
        january: 50,
        february: 0,
        march: 0,
      },
    ];
    const yearly = aggregateYearlyHistory(history);
    expect(yearly[0]?.yala).toBe(350);
    expect(yearly[0]?.maha).toBe(850);
    expect(yearly[0]?.total).toBe(1200);

    const monthly = buildMonthlyCalendar(history);
    expect(monthly).toHaveLength(12);
    expect(monthly[7]?.month).toBe("Nov");
    expect(monthly[7]?.average).toBe(400);
  });

  it("filters and sorts district comparisons", () => {
    const districts: DistrictComparison[] = [
      {
        year: "2025",
        district: "Ampara",
        yalaTotal: 256627,
        mahaTotal: 4151,
        combinedTotal: 260778,
      },
      {
        year: "2025",
        district: "Polonnaruwa",
        yalaTotal: 307803,
        mahaTotal: 2521,
        combinedTotal: 310324,
      },
    ];
    const byTotal = filterAndSortDistricts(districts, { query: "", sortBy: "total-desc" });
    expect(byTotal[0]?.district).toBe("Polonnaruwa");

    const byMaha = filterAndSortDistricts(districts, { query: "", sortBy: "maha-desc" });
    expect(byMaha[0]?.district).toBe("Ampara");
  });

  it("enforces cache TTL boundaries cleanly", () => {
    const now = 1_700_000_000_000;
    expect(isCacheValid(now - 60_000, 15 * 60_000, now)).toBe(true);
    expect(isCacheValid(now - 16 * 60_000, 15 * 60_000, now)).toBe(false);
    expect(isCacheValid(0, 15 * 60_000, now)).toBe(false);
  });
});
