import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Database, Globe, MapPin, Sprout } from "lucide-react";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-ocean-foreground/10 bg-gradient-to-b from-[#0a2735] via-[#0d3244] to-[#08202c] text-ocean-foreground">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-harvest/40 to-transparent" />

      <div className="mx-auto max-w-6xl px-4 pb-10 pt-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-harvest/20 text-harvest ring-1 ring-harvest/30">
                <Sprout className="h-5 w-5" />
              </div>
              <span className="font-display text-2xl font-bold tracking-tight text-ocean-foreground">
                LankaGrow <span className="text-harvest">3D</span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ocean-foreground/75">
              An interactive agricultural atlas for Sri Lanka combining live Department of
              Agriculture data, crop cultivation extents, and 3D specimen visualizations.
            </p>

            <div className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-ocean-foreground/15 bg-ocean-foreground/8 px-4 py-2 text-xs font-medium text-ocean-foreground/90 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-harvest opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-harvest" />
              </span>
              <Database className="h-3.5 w-3.5 text-harvest" />
              <span>7 Live Public DOA Endpoints Connected</span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ocean-foreground/55">
              Explore Atlas
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="text-ocean-foreground/80 transition hover:text-harvest">
                  Overview & Dashboard
                </Link>
              </li>
              <li>
                <Link
                  to="/"
                  hash="atlas"
                  className="text-ocean-foreground/80 transition hover:text-harvest"
                >
                  3D Sri Lanka Map
                </Link>
              </li>
              <li>
                <Link
                  to="/crops/$cropId"
                  params={{ cropId: "paddy" }}
                  className="text-ocean-foreground/80 transition hover:text-harvest"
                >
                  Paddy Profile
                </Link>
              </li>
              <li>
                <Link
                  to="/crops/$cropId"
                  params={{ cropId: "chilli" }}
                  className="text-ocean-foreground/80 transition hover:text-harvest"
                >
                  Chilli Profile
                </Link>
              </li>
            </ul>
          </div>

          {/* Data Sources & Attribution */}
          <div className="md:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ocean-foreground/55">
              Data Attribution
            </h3>
            <div className="mt-4 rounded-2xl border border-ocean-foreground/12 bg-ocean-foreground/6 p-4 backdrop-blur-sm">
              <div className="flex items-start gap-3">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-harvest" />
                <div>
                  <p className="text-sm font-semibold text-ocean-foreground">
                    Department of Agriculture, Sri Lanka
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ocean-foreground/70">
                    Agronomic profiles, certified varieties, pest listings, and provincial
                    cultivation extents are sourced from public DOA datasets.
                  </p>
                  <p className="mt-2 text-xs font-semibold">
                    Data source: Department of Agriculture, Sri Lanka
                  </p>
                  <a
                    href="https://doa.gov.lk"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-harvest transition hover:underline"
                  >
                    Visit doa.gov.lk
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-ocean-foreground/10 pt-6 text-xs text-ocean-foreground/60 sm:flex-row">
          <p>© {year} LankaGrow 3D. Built for Sri Lankan agricultural insights.</p>
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-harvest" />
            <span>Sri Lanka · Data year: 2025</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
