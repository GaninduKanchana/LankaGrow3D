import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { Crop3DViewer } from "@/components/Crop3DViewer";
import { getCropModelUrl } from "@/lib/crop-models";
import { Sprout, ArrowLeft, Sparkles } from "lucide-react";
import { AnalyticsCharts } from "@/components/AnalyticsCharts";
import { getCropImageUrl } from "@/lib/crop-images";
import { getCropAnalytics, getDoaOverview } from "@/lib/doa.functions";
import { formatHectares } from "@/lib/doa-logic";
import { TRANSLATIONS, type Language } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { useWikiImage } from "@/lib/use-wiki-image";

export const Route = createFileRoute("/crops/$cropId")({
  head: () => ({ meta: [{ title: "Crop Profile — LankaGrow 3D" }] }),
  component: CropDetailPage,
});

// Order: English, Sinhala, Tamil
const TEXT = {
  map: ["Project in 3D Map", "3D සිතියමේ පෙන්වන්න", "3D வரைபடத்தில் காட்டு"],
  top: [
    "Top producing provinces (2025)",
    "ප්‍රමුඛ නිෂ්පාදන පළාත් (2025)",
    "முன்னணி உற்பத்தி மாகாணங்கள் (2025)",
  ],
  back: ["Back to home", "මුල් පිටුවට", "முகப்புக்குத் திரும்பு"],
  overview: ["Overview", "දළ විශ්ලේෂණය", "மேலோட்டம்"],
  growing: ["Growing conditions", "වගා තත්ත්වයන්", "வளர்ப்பு நிலைமைகள்"],
  cultivation: ["Cultivation data", "වගා දත්ත", "பயிர்ச்செய்கைத் தரவு"],
  varieties: ["Varieties", "ප්‍රභේද", "வகைகள்"],
  pests: ["Pests", "පළිබෝධ", "பீடைகள்"],
  family: ["Family", "කුලය", "குடும்பம்"],
  category: ["Category", "කාණ්ඩය", "பிரிவு"],
  type: ["Crop type", "බෝග වර්ගය", "பயிர் வகை"],
  code: ["DOA code", "DOA කේතය", "DOA குறியீடு"],
  extent: ["Cultivated extent 2025", "වගා බිම් ප්‍රමාණය 2025", "பயிரிடப்பட்ட பரப்பு 2025"],
  temp: ["Temperature", "උෂ්ණත්වය", "வெப்பநிலை"],
  rain: ["Annual rainfall", "වාර්ෂික වර්ෂාපතනය", "ஆண்டு மழைவீழ்ச்சி"],
  altitude: ["Altitude", "උන්නතාංශය", "உயரம்"],
  soil: ["Soil type", "පස් වර්ගය", "மண் வகை"],
  soilInfo: ["Soil characteristics", "පසෙහි ලක්ෂණ", "மண்ணின் இயல்புகள்"],
  ph: ["Soil pH", "පසෙහි pH", "மண் pH"],
  nursery: ["Nursery period", "තවාන් කාලය", "நாற்றுமேடைக் காலம்"],
  harvest: ["Harvesting", "අස්වනු නෙළීම", "அறுவடை"],
  areas: ["Suitable areas", "සුදුසු ප්‍රදේශ", "பொருத்தமான பகுதிகள்"],
  none: ["Not listed by DOA", "DOA දත්තවල නැත", "DOA தரவில் இல்லை"],
  search: ["Search varieties", "ප්‍රභේද සොයන්න", "வகைகளைத் தேடு"],
  loading: ["Loading…", "පූරණය වෙමින්…", "ஏற்றப்படுகிறது…"],
  fail: ["Could not load data", "දත්ත ලබාගත නොහැකි විය", "தரவை ஏற்ற முடியவில்லை"],
  retry: ["Retry", "නැවත උත්සාහ කරන්න", "மீண்டும் முயற்சி"],
  missing: ["Crop not found", "බෝගය හමු නොවීය", "பயிர் கிடைக்கவில்லை"],
} as const;

const LANGS: [Language, string][] = [
  ["en", "EN"],
  ["si", "සිංහල"],
  ["ta", "தமிழ்"],
];

const card = "rounded-2xl border border-border bg-card p-5";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16">
      <h2 className="mb-3 text-xl font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function CropDetailPage() {
  const { cropId } = Route.useParams();
  const [lang, setLang] = useLang();
  const [query, setQuery] = useState("");
  const [imgError, setImgError] = useState(false);
  useEffect(() => setImgError(false), [cropId]);
  const i = lang === "si" ? 1 : lang === "ta" ? 2 : 0;
  const tx = (k: keyof typeof TEXT) => TEXT[k][i];

  const overviewQuery = useQuery({
    queryKey: ["doa-overview"],
    queryFn: () => getDoaOverview({ data: {} }),
  });
  const overview = overviewQuery.data;
  const param = cropId.trim().toLowerCase();
  const crop = overview?.crops.find(
    (c) =>
      String(c.id) === param ||
      c.cropId.toLowerCase() === param ||
      c.description.toLowerCase().replace(/\s+/g, "-") === param,
  );

  const analyticsQuery = useQuery({
    queryKey: ["doa-analytics", crop?.id, 2025],
    queryFn: () => getCropAnalytics({ data: { cropId: crop!.id, year: 2025 } }),
    enabled: Boolean(crop),
  });
  const analytics = analyticsQuery.data;
  const retry = () => {
    void overviewQuery.refetch();
    if (crop) void analyticsQuery.refetch();
  };
  const retryButton = (
    <button
      type="button"
      onClick={retry}
      className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
    >
      {tx("retry")}
    </button>
  );

  const hasLocal = Boolean(crop && getCropImageUrl(crop.description, crop.scientificName));
  const wiki = useWikiImage(hasLocal ? undefined : crop?.description, crop?.scientificName);

  if (!crop) {
    const failed = overviewQuery.isError || Boolean(overview?.error);
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-card px-4">
        <p role={failed ? "alert" : "status"} className="font-semibold text-foreground">
          {overviewQuery.isLoading ? tx("loading") : failed ? tx("fail") : tx("missing")}
        </p>
        {failed && retryButton}
        <Link to="/" className="text-sm text-primary underline">
          {tx("back")}
        </Link>
      </main>
    );
  }

  const customModelUrl = getCropModelUrl(crop.description, crop.scientificName);
  const localImage = getCropImageUrl(crop.description, crop.scientificName);
  const cropImageUrl = localImage ?? wiki.data?.url;

  const defaultCard =
    cropImageUrl && !imgError ? (
      <div
        className="relative flex w-full flex-col justify-end overflow-hidden rounded-3xl border border-ocean-foreground/15 bg-[#0a2735] shadow-xl"
        style={{ height: "390px" }}
      >
        <img
          src={cropImageUrl}
          alt={crop.description}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition duration-500 hover:scale-105"
        />
        {!localImage && wiki.data?.page && (
          <a
            href={wiki.data.page}
            target="_blank"
            rel="noreferrer"
            className="absolute right-3 top-3 z-10 rounded-full bg-black/60 px-3 py-1 text-[11px] text-white"
          >
            Photo: Wikipedia
          </a>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a2735]/95 via-[#0a2735]/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 text-ocean-foreground">
          <span className="font-display text-2xl font-bold drop-shadow">{crop.description}</span>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-xs font-medium text-ocean-foreground/85">
              {crop.categoryName}
            </span>
            {crop.cropId && (
              <span className="rounded-full bg-ocean-foreground/15 px-2.5 py-0.5 font-mono text-[10px] text-ocean-foreground/90 backdrop-blur-sm">
                DOA Code: {crop.cropId}
              </span>
            )}
          </div>
        </div>
      </div>
    ) : (
      <div
        className="flex w-full flex-col items-center justify-center rounded-3xl border border-ocean-foreground/15 bg-gradient-to-b from-[#17556b] via-[#103b4d] to-[#0a2735] p-8 text-center text-ocean-foreground shadow-xl"
        style={{ height: "390px" }}
      >
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-harvest/20 text-harvest">
          <Sprout className="h-11 w-11" />
        </div>
        <span className="mt-5 font-display text-2xl font-bold">{crop.description}</span>
        <span className="mt-1 text-xs font-medium text-ocean-foreground/75">
          {crop.categoryName}
        </span>
        {crop.cropId && (
          <span className="mt-3 rounded-full bg-ocean-foreground/10 px-3 py-1 font-mono text-[11px] text-ocean-foreground/85">
            DOA Code: {crop.cropId}
          </span>
        )}
      </div>
    );

  const varieties = (overview?.varieties ?? []).filter((v) => v.cropId === crop.cropId);
  const shown = varieties.filter((v) => v.cropVariety.toLowerCase().includes(query.toLowerCase()));
  const extent = (analytics?.provinceSummary ?? []).reduce((sum, p) => sum + p.total, 0);
  const provinces = analytics?.provinceSummary ?? [];
  const totalHectares = provinces.reduce((sum, p) => sum + p.total, 0);
  const topProvinces = [...provinces]
    .filter((p) => p.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
  const maxProvinceTotal = topProvinces[0]?.total ?? 1;

  const failed = analyticsQuery.isError || Boolean(analytics?.error);

  const facts = [
    [tx("family"), crop.family],
    [tx("category"), [crop.categoryName, crop.subCategoryName].filter(Boolean).join(" · ")],
    [tx("type"), crop.cropType],
    [tx("code"), crop.cropId],
    [tx("extent"), extent > 0 ? `${formatHectares(extent)} ha` : null],
  ];
  const conditions = [
    [tx("temp"), crop.optimumTemperature],
    [tx("rain"), crop.annualRainfall],
    [tx("altitude"), crop.altitude],
    [tx("soil"), crop.soilType],
    [tx("ph"), crop.soilPhRange],
    [tx("soilInfo"), crop.soilCharacteristics],
    [tx("nursery"), crop.nurseryEstablishmentPeriod],
    [tx("harvest"), crop.harvesting],
    [tx("areas"), crop.suitableCultivationAreas],
  ];
  const grid = (rows: (string | null | undefined)[][]) => (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(([label, value]) => (
        <div key={label} className={card}>
          <dt className="text-xs font-semibold text-primary">{label}</dt>
          <dd className="mt-1 text-sm text-foreground">{value || tx("none")}</dd>
        </div>
      ))}
    </dl>
  );
  const tabs = ["overview", "growing", "cultivation", "varieties", "pests"] as const;

  return (
    <main className="min-h-screen bg-background pb-20">
      {/* Deep Ocean Hero Banner matching Home Atlas */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0e3446] via-[#13465c] to-[#17546d] pb-14 pt-5 text-ocean-foreground">
        {/* Top Floating Nav */}
        <div className="relative z-10 mx-auto flex max-w-6xl justify-end gap-1 px-4 py-3">
          {LANGS.map(([code, label]) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => setLang(code)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${lang === code ? "bg-harvest text-foreground" : "bg-ocean-foreground/10 text-ocean-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <header className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-ocean-foreground/12 px-4 py-2 text-xs font-semibold text-ocean-foreground backdrop-blur-md transition hover:bg-ocean-foreground/20"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-harvest" />
            {tx("back")}
          </Link>

          <div className="flex items-center gap-2.5">
            {crop.cropId && (
              <span className="hidden rounded-full bg-ocean-foreground/10 px-3.5 py-1.5 font-mono text-xs text-ocean-foreground/85 sm:inline-block">
                DOA {crop.cropId}
              </span>
            )}
            <Link
              to="/"
              search={{ cropId: crop.id }}
              hash="atlas"
              className="inline-flex items-center gap-1.5 rounded-full bg-harvest px-4 py-2 text-xs font-bold text-harvest-foreground shadow-md transition hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {tx("map")}
            </Link>
          </div>
        </header>

        {/* Hero 2-Column Stage */}
        <div className="mx-auto mt-8 grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[410px_1fr]">
          {/* Left: Interactive 3D Specimen Viewer or Crop Image Fallback */}
          <div>
            {customModelUrl ? (
              <Crop3DViewer modelUrl={customModelUrl} fallback={defaultCard} />
            ) : (
              defaultCard
            )}
          </div>

          {/* Right: Crop Title, Taxonomy & Live Telemetry */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-harvest px-3.5 py-1 text-xs font-bold text-harvest-foreground">
                {crop.categoryName}
              </span>
              {crop.cropType && (
                <span className="rounded-full bg-ocean-foreground/12 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ocean-foreground/90">
                  {crop.cropType}
                </span>
              )}
              {crop.cropId && (
                <span className="rounded-full bg-ocean-foreground/12 px-3 py-1 font-mono text-xs text-ocean-foreground/85">
                  Code: {crop.cropId}
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-ocean-foreground sm:text-5xl">
              {crop.description}
            </h1>

            {crop.scientificName && (
              <p className="mt-2 text-lg italic text-ocean-foreground/85">
                {crop.scientificName}
                {crop.family ? (
                  <span className="not-italic text-sm text-ocean-foreground/70">
                    {" "}
                    · Family {crop.family}
                  </span>
                ) : null}
              </p>
            )}

            {/* Telemetry Readout Cards */}
            <div className="mt-7 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-ocean-foreground/15 bg-ocean-foreground/10 p-4 backdrop-blur-md">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ocean-foreground/70">
                  {tx("extent")}
                </div>
                <div className="mt-1 font-display text-xl font-bold text-harvest sm:text-2xl">
                  {totalHectares > 0
                    ? `${formatHectares(totalHectares)} ha`
                    : analytics?.error
                      ? tx("fail")
                      : "DOA Listed"}
                </div>
              </div>

              <div className="rounded-2xl border border-ocean-foreground/15 bg-ocean-foreground/10 p-4 backdrop-blur-md">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ocean-foreground/70">
                  {tx("varieties")}
                </div>
                <div className="mt-1 font-display text-xl font-bold text-ocean-foreground sm:text-2xl">
                  {varieties.length}
                </div>
              </div>

              <div className="rounded-2xl border border-ocean-foreground/15 bg-ocean-foreground/10 p-4 backdrop-blur-md">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ocean-foreground/70">
                  {tx("pests")}
                </div>
                <div className="mt-1 font-display text-xl font-bold text-ocean-foreground sm:text-2xl">
                  {crop.pests?.length ?? 0}
                </div>
              </div>
            </div>

            {/* Leading Cultivation Provinces Bar */}
            {topProvinces.length > 0 && (
              <div className="mt-6 rounded-2xl border border-ocean-foreground/15 bg-ocean-foreground/8 p-4 backdrop-blur-md">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ocean-foreground/75">
                  {tx("top")}
                </div>
                <div className="mt-3 space-y-2.5">
                  {topProvinces.map((p) => {
                    const pct = Math.max(8, Math.round((p.total / maxProvinceTotal) * 100));
                    return (
                      <div key={p.province} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ocean-foreground">{p.province}</span>
                          <span className="font-semibold text-harvest">
                            {formatHectares(p.total)} ha
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-ocean-foreground/15">
                          <div
                            className="h-full rounded-full bg-harvest"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <nav className="sticky top-0 z-10 border-y border-border bg-card">
        <div className="mx-auto flex max-w-6xl gap-5 overflow-x-auto px-4 py-3 text-sm font-semibold text-primary">
          {tabs.map((k) => (
            <a key={k} href={`#${k}`} className="whitespace-nowrap">
              {tx(k)}
            </a>
          ))}
        </div>
      </nav>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <Section id="overview" title={tx("overview")}>
          {grid(facts)}
        </Section>
        <Section id="growing" title={tx("growing")}>
          {grid(conditions)}
        </Section>
        <Section id="cultivation" title={tx("cultivation")}>
          {failed && (
            <div role="alert" className={`${card} flex items-center justify-between gap-3`}>
              <span className="text-sm">{tx("fail")}</span>
              {retryButton}
            </div>
          )}
          <AnalyticsCharts
            compact
            t={TRANSLATIONS[lang]}
            cropName={crop.description}
            historical={analytics?.historical ?? []}
            districts={analytics?.districtComparison ?? []}
            isLoading={analyticsQuery.isLoading}
          />
        </Section>
        <Section id="varieties" title={`${tx("varieties")} (${varieties.length})`}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tx("search")}
            aria-label={tx("search")}
            className="mb-3 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm sm:w-72"
          />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((v, n) => (
              <li key={`${v.cropVariety}-${n}`} className={card}>
                <p className="font-semibold">{v.cropVariety}</p>
                {v.description && (
                  <p className="mt-1 text-xs text-muted-foreground">{v.description}</p>
                )}
              </li>
            ))}
          </ul>
          {shown.length === 0 && <p className="text-sm text-muted-foreground">{tx("none")}</p>}
        </Section>
        <Section id="pests" title={`${tx("pests")} (${crop.pests.length})`}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {crop.pests.map((p) => (
              <li key={p.id} className={card}>
                <p className="font-semibold">{p.pestName}</p>
                <p className="text-xs italic text-muted-foreground">{p.scientificName}</p>
              </li>
            ))}
          </ul>
          {crop.pests.length === 0 && <p className="text-sm text-muted-foreground">{tx("none")}</p>}
        </Section>
      </div>
    </main>
  );
}
