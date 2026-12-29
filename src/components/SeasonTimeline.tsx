import { Calendar } from "lucide-react";

import type { AgriSeason } from "@/lib/doa-types";
import type { TranslationSet } from "@/lib/i18n";

interface SeasonTimelineProps {
  t: TranslationSet;
  seasons: AgriSeason[];
}

function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso.slice(0, 10);
  return parsed.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function SeasonTimeline({ t, seasons }: SeasonTimelineProps) {
  const currentYearCap = new Date().getFullYear() + 1;
  const relevant = seasons.filter((s) => s.year > 0 && s.year <= currentYearCap);
  const recentSeasons = (relevant.length > 0 ? relevant : seasons).slice(0, 8);

  return (
    <section id="seasons" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        {t.seasonsHeading}
      </h2>
      <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">{t.seasonsSub}</p>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {recentSeasons.map((season) => {
          const isYala = season.seasonName.toLowerCase().includes("yala");
          return (
            <div
              key={season.id}
              className="rounded-2xl border bg-card p-4 transition hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    isYala
                      ? "bg-accent text-accent-foreground"
                      : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  {isYala ? "YALA" : "MAHA"}
                </span>
                <span className="text-xs font-medium text-muted-foreground">{season.year}</span>
              </div>
              <h3 className="mt-2.5 text-lg font-semibold text-card-foreground">
                {season.seasonName}
              </h3>
              <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>
                  {formatShortDate(season.startDate)} — {formatShortDate(season.endDate)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
