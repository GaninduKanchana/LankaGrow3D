export interface CropCategory {
  id: number;
  categoryId: string;
  description: string;
}

export interface CropPest {
  id: number;
  pestName: string;
  scientificName: string;
}

export interface CropItem {
  id: number;
  cropId: string;
  description: string;
  cropType: string;
  scientificName: string;
  family: string;
  optimumTemperature: string | null;
  annualRainfall: string | null;
  altitude: string | null;
  suitableCultivationAreas: string | null;
  soilCharacteristics: string | null;
  soilPhRange: string | null;
  soilType: string | null;
  nurseryEstablishmentPeriod: string | null;
  harvesting: string | null;
  categoryId: number | null;
  categoryName: string;
  subCategoryName: string;
  pests: CropPest[];
}

export interface CropVariety {
  cropName: string;
  cropId: string;
  cropType: string;
  cropVariety: string;
  description: string | null;
}

export interface ProvinceItem {
  id: number;
  name: string;
  code: string;
}

export interface AgriSeason {
  id: number;
  code: string;
  year: number;
  month: number;
  seasonName: string;
  startDate: string | null;
  endDate: string | null;
}

export interface ProvinceSummary {
  year: string;
  province: string;
  total: number;
}

export interface DistrictComparison {
  year: string;
  district: string;
  yalaTotal: number;
  mahaTotal: number;
  combinedTotal: number;
}

export interface HistoricalYear {
  id: number;
  seasonName: string;
  cropName: string;
  year: number;
  april: number;
  may: number;
  june: number;
  july: number;
  august: number;
  september: number;
  october: number;
  november: number;
  december: number;
  january: number;
  february: number;
  march: number;
}

export interface DoaOverviewResponse {
  ok: boolean;
  error: string | null;
  fromCache: boolean;
  fetchedAt: number;
  crops: CropItem[];
  categories: CropCategory[];
  varieties: CropVariety[];
  provinces: ProvinceItem[];
  seasons: AgriSeason[];
}

export interface DoaCropAnalyticsResponse {
  ok: boolean;
  error: string | null;
  fromCache: boolean;
  fetchedAt: number;
  cropId: number;
  year: number;
  provinceSummary: ProvinceSummary[];
  districtComparison: DistrictComparison[];
  historical: HistoricalYear[];
}
