import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  LayoutGrid,
  Table as TableIcon,
  Search,
  Sparkles,
  Thermometer,
  Droplets,
  MapPin,
} from "lucide-react";

import { countVarietiesByCrop, filterAndSortCrops, type CropSortKey } from "@/lib/doa-logic";
import type { CropCategory, CropItem, CropVariety } from "@/lib/doa-types";
import type { TranslationSet } from "@/lib/i18n";

interface CropExplorerProps {
  t: TranslationSet;
  crops: CropItem[];
  categories: CropCategory[];
  varieties: CropVariety[];
  selectedCropId: number;
  onProjectTo3D: (cropId: number) => void;
}

export function CropExplorer({
  t,
  crops,
  categories,
  varieties,
  onProjectTo3D,
}: CropExplorerProps) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [cropType, setCropType] = useState("");
  const [sortBy, setSortBy] = useState<CropSortKey>("varieties-desc");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const varietyCountByCropId = useMemo(() => countVarietiesByCrop(varieties), [varieties]);
  const cropTypes = useMemo(
    () => Array.from(new Set(crops.map((c) => c.cropType).filter(Boolean))).sort(),
    [crops],
  );

  const filtered = useMemo(
    () =>
      filterAndSortCrops(crops, {
        query,
        categoryId,
        cropType,
        sortBy,
        varietyCountByCropId,
      }),
    [crops, query, categoryId, cropType, sortBy, varietyCountByCropId],
  );

  const hasFilters = query.trim().length > 0 || categoryId !== null || cropType.length > 0;

  return (
    <section id="crops" className="border-t bg-muted/40 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {t.cropsHeading}
              <span className="ml-2 text-lg font-normal text-muted-foreground">
                ({filtered.length})
              </span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
              {t.cropsSub}
            </p>
          </div>

          <div className="inline-flex self-start rounded-xl border bg-card p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                viewMode === "cards"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {t.cardView}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                viewMode === "table"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              {t.tableView}
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryId(null)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              categoryId === null
                ? "bg-primary text-primary-foreground"
                : "border bg-card text-foreground hover:bg-secondary"
            }`}
          >
            {t.allCategories} ({crops.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryId(categoryId === cat.id ? null : cat.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                categoryId === cat.id
                  ? "bg-primary text-primary-foreground"
                  : "border bg-card text-foreground hover:bg-secondary"
              }`}
            >
              {cat.description}
            </button>
          ))}
        </div>

        {/* Search, Type Filter & Sort Bar */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchCrops}
              className="w-full rounded-xl border border-input bg-card py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <select
            value={cropType}
            onChange={(e) => setCropType(e.target.value)}
            aria-label="Crop type"
            className="rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">{t.allTypes}</option>
            {cropTypes.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CropSortKey)}
            aria-label="Sort crops"
            className="rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="varieties-desc">{t.sortVarieties}</option>
            <option value="name-asc">{t.sortAZ}</option>
            <option value="name-desc">{t.sortZA}</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategoryId(null);
                setCropType("");
              }}
              className="rounded-xl border border-input bg-card px-4 py-2.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
            >
              {t.clearFilters}
            </button>
          )}
        </div>

        {/* Results */}
        {filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border bg-card p-10 text-center text-sm text-muted-foreground">
            {t.noMatches}
          </div>
        ) : viewMode === "cards" ? (
          <div className="mt-6 max-h-[680px] overflow-y-auto p-1 pr-2">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((crop) => {
                const varCount = varietyCountByCropId[crop.cropId] ?? 0;
                return (
                  <article
                    key={crop.id}
                    className="group flex flex-col justify-between rounded-2xl border bg-card p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">
                          {crop.categoryName}
                        </span>
                        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          {crop.cropType}
                        </span>
                      </div>

                      <Link
                        to="/crops/$cropId"
                        params={{ cropId: String(crop.id) }}
                        className="mt-3 block text-xl font-semibold text-card-foreground transition hover:text-primary"
                      >
                        {crop.description}
                      </Link>
                      {crop.scientificName && (
                        <p className="text-xs italic text-muted-foreground">
                          {crop.scientificName}
                        </p>
                      )}

                      <dl className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                        {crop.optimumTemperature && (
                          <div className="flex items-center gap-2">
                            <Thermometer className="h-3.5 w-3.5 shrink-0 text-terracotta" />
                            <span className="truncate">{crop.optimumTemperature}</span>
                          </div>
                        )}
                        {crop.annualRainfall && (
                          <div className="flex items-center gap-2">
                            <Droplets className="h-3.5 w-3.5 shrink-0 text-ocean" />
                            <span className="truncate">{crop.annualRainfall}</span>
                          </div>
                        )}
                        {crop.soilType && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="truncate">{crop.soilType}</span>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t pt-3.5">
                      <span className="text-xs font-semibold text-primary">
                        {varCount} {t.varietiesHeading}
                      </span>
                      <div className="flex items-center gap-2">
                        <Link
                          to="/crops/$cropId"
                          params={{ cropId: String(crop.id) }}
                          className="rounded-lg border px-2.5 py-1 text-xs font-semibold text-foreground transition hover:bg-secondary"
                        >
                          {t.viewDetails}
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            onProjectTo3D(crop.id);
                            document
                              .getElementById("atlas")
                              ?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                        >
                          <Sparkles className="h-3 w-3" />
                          3D
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-6 max-h-[680px] overflow-x-auto overflow-y-auto rounded-2xl border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-muted text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Crop</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Temp</th>
                  <th className="px-4 py-3 text-right">Varieties</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((crop) => (
                  <tr key={crop.id} className="hover:bg-muted/50">
                    <td className="px-4 py-3">
                      <Link
                        to="/crops/$cropId"
                        params={{ cropId: String(crop.id) }}
                        className="font-semibold text-foreground transition hover:text-primary"
                      >
                        {crop.description}
                      </Link>
                      <div className="text-xs italic text-muted-foreground">
                        {crop.scientificName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{crop.categoryName}</td>
                    <td className="px-4 py-3 text-xs font-medium text-muted-foreground">
                      {crop.cropType}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {crop.optimumTemperature ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-primary">
                      {varietyCountByCropId[crop.cropId] ?? 0}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to="/crops/$cropId"
                        params={{ cropId: String(crop.id) }}
                        className="inline-block rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-secondary"
                      >
                        {t.viewDetails}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
