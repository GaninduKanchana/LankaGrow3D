import { Compass, RefreshCw, RotateCw, Sprout, Sun, CloudRain, Layers } from "lucide-react";

import { formatHectares } from "@/lib/doa-logic";
import type { CropItem, ProvinceSummary } from "@/lib/doa-types";
import { LANGUAGE_LABELS, translateProvince, type Language, type TranslationSet } from "@/lib/i18n";
import { SriLankaScene, type SeasonMood } from "@/scene/SriLankaScene";

interface HeroAtlasProps {
  t: TranslationSet;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  crops: CropItem[];
  selectedCropId: number;
  onSelectCrop: (cropId: number) => void;
  provinceSummary: ProvinceSummary[];
  selectedProvince: string | null;
  onSelectProvince: (province: string | null) => void;
  mood: SeasonMood;
  onChangeMood: (mood: SeasonMood) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  fromCache: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  totalCrops: number;
  totalVarieties: number;
  totalSeasons: number;
}

const FEATURED_CROP_IDS = [1, 3, 2, 4, 5, 6];

export function HeroAtlas({
  t,
  lang,
  onChangeLang,
  crops,
  selectedCropId,
  onSelectCrop,
  provinceSummary,
  selectedProvince,
  onSelectProvince,
  mood,
  onChangeMood,
  autoRotate,
  onToggleAutoRotate,
  fromCache,
  isRefreshing,
  onRefresh,
  totalCrops,
  totalVarieties,
  totalSeasons,
}: HeroAtlasProps) {
  const featuredCrops = crops.filter((c) => FEATURED_CROP_IDS.includes(c.id));
  const activeCrop = crops.find((c) => c.id === selectedCropId);
  const activeCropName = activeCrop?.description ?? "Paddy";

  const nationalTotal = provinceSummary.reduce((sum, p) => sum + p.total, 0);
  const selectedRow = selectedProvince
    ? provinceSummary.find((p) => p.province === selectedProvince)
    : undefined;
  const topProvince = [...provinceSummary].sort((a, b) => b.total - a.total)[0];

  return (
    <section id="atlas" className="relative min-h-[90svh] w-full overflow-hidden">
      {/* Full-Bleed Interactive 3D Canvas */}
      <div className="absolute inset-0">
        <SriLankaScene
          provinceSummary={provinceSummary}
          selectedProvince={selectedProvince}
          onSelectProvince={onSelectProvince}
          mood={mood}
          autoRotate={autoRotate}
          lang={lang}
          cropName={activeCropName}
          hectaresLabel={t.hectares}
        />
      </div>

      {/* Top Floating Navigation Bar */}
      <header className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6">
        <a
          href="#atlas"
          className="hud-panel inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-foreground transition hover:scale-[1.01]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Sprout className="h-4 w-4" />
          </span>
          <span className="font-display text-base font-bold tracking-tight">LankaGrow 3D</span>
        </a>

        <nav className="hud-panel hidden items-center gap-1 rounded-full px-2 py-1.5 text-sm font-medium text-foreground md:flex">
          <a href="#atlas" className="rounded-full px-3 py-1 transition hover:bg-secondary">
            {t.navAtlas}
          </a>
          <a href="#analytics" className="rounded-full px-3 py-1 transition hover:bg-secondary">
            {t.navAnalytics}
          </a>
          <a href="#crops" className="rounded-full px-3 py-1 transition hover:bg-secondary">
            {t.navCrops}
          </a>
          <a href="#seasons" className="rounded-full px-3 py-1 transition hover:bg-secondary">
            {t.navSeasons}
          </a>
        </nav>

        <div className="flex items-center gap-2">
          {/* Trilingual Language Switcher */}
          <div
            className="hud-panel inline-flex items-center rounded-full p-1 text-xs font-semibold"
            role="group"
            aria-label="Language"
          >
            {(["en", "si", "ta"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`rounded-full px-2.5 py-1 transition ${
                  lang === code
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-foreground/80 hover:text-foreground"
                }`}
              >
                {LANGUAGE_LABELS[code]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="hud-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-card disabled:opacity-60"
            title={t.refresh}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-primary ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">{fromCache ? t.cachedBadge : t.liveBadge}</span>
          </button>
        </div>
      </header>

      {/* Hero Overlay Grid */}
      <div className="pointer-events-none relative z-10 mx-auto flex min-h-[calc(90svh-76px)] max-w-7xl flex-col justify-between px-4 py-6 sm:px-6">
        {/* Top-left Headline & Crop Selector */}
        <div className="animate-fade-rise pointer-events-auto max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-ocean/70 px-3.5 py-1 text-xs font-semibold tracking-wide text-ocean-foreground backdrop-blur-md">
            <Layers className="h-3.5 w-3.5 text-harvest" />
            {t.eyebrow}
          </p>
          <h1 className="mt-3 text-4xl font-semibold leading-[1.05] tracking-tight text-ocean-foreground drop-shadow-sm sm:text-5xl lg:text-6xl">
            {t.heroTitle}
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-ocean-foreground/90 sm:text-base">
            {t.heroSubtitle}
          </p>

          {/* Live 3D Map Crop Switcher */}
          {featuredCrops.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {featuredCrops.map((crop) => {
                const active = crop.id === selectedCropId;
                return (
                  <button
                    key={crop.id}
                    type="button"
                    onClick={() => onSelectCrop(crop.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-harvest text-harvest-foreground shadow-md"
                        : "hud-panel text-foreground hover:bg-card"
                    }`}
                  >
                    {crop.description}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom HUD Bar: 3D Scene Controls + Live Telemetry */}
        <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          {/* Left: 3D Lighting & Orbit Controls */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div className="hud-panel inline-flex items-center rounded-full p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onChangeMood("yala")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${
                  mood === "yala"
                    ? "bg-harvest text-harvest-foreground shadow-sm"
                    : "text-foreground/80 hover:text-foreground"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                {t.moodYala}
              </button>
              <button
                type="button"
                onClick={() => onChangeMood("maha")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${
                  mood === "maha"
                    ? "bg-ocean text-ocean-foreground shadow-sm"
                    : "text-foreground/80 hover:text-foreground"
                }`}
              >
                <CloudRain className="h-3.5 w-3.5" />
                {t.moodMaha}
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleAutoRotate}
              className={`hud-panel inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                autoRotate ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? "animate-spin" : ""}`} />
              {t.autoRotate}
            </button>

            <span className="hidden items-center gap-1.5 rounded-full bg-ocean/60 px-3 py-1.5 text-xs text-ocean-foreground/90 backdrop-blur-md xl:inline-flex">
              <Compass className="h-3.5 w-3.5 text-harvest" />
              {t.dragHint}
            </span>
          </div>

          {/* Right: Live Province / National Readout */}
          <div className="hud-panel pointer-events-auto grid grid-cols-2 gap-4 rounded-2xl p-4 sm:grid-cols-4 lg:min-w-[460px]">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {selectedProvince ? t.selectedProvince : t.nationalTotal}
              </div>
              <div className="mt-0.5 font-display text-lg font-bold text-foreground">
                {selectedProvince ? translateProvince(selectedProvince, lang) : activeCropName}
              </div>
              <div className="text-xs font-semibold text-primary">
                {formatHectares(selectedRow ? selectedRow.total : nationalTotal)} {t.hectares}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t.cropsTracked}
              </div>
              <div className="mt-0.5 font-display text-xl font-bold text-foreground">
                {totalCrops}
              </div>
              <div className="text-xs text-muted-foreground">
                {topProvince ? translateProvince(topProvince.province, lang) : t.allProvinces}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t.varietiesCount}
              </div>
              <div className="mt-0.5 font-display text-xl font-bold text-foreground">
                {totalVarieties}
              </div>
              <div className="text-xs text-muted-foreground">DOA Certified</div>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t.seasonsRecorded}
              </div>
              <div className="mt-0.5 font-display text-xl font-bold text-foreground">
                {totalSeasons}
              </div>
              {selectedProvince ? (
                <button
                  type="button"
                  onClick={() => onSelectProvince(null)}
                  className="text-xs font-semibold text-primary underline-offset-2 hover:underline"
                >
                  {t.allProvinces}
                </button>
              ) : (
                <div className="text-xs text-muted-foreground">Yala & Maha</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
