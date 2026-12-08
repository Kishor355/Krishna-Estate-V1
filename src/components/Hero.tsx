"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, MoveUpRight, ShieldCheck, Sparkles } from "lucide-react";
import { VenturePreview } from "./VenturePreview";
import { projectPlot } from "@/lib/disclosure";
import { STATUS_META, STATUS_ORDER, countByStatus } from "@/lib/status";
import { ALL_VENTURES, getVenture } from "@/lib/plans";
import { usePlotMetadata, withPlotMetadata } from "@/lib/plotMetadataStore";
import { useHostedCatalogue } from "@/lib/hostedClient";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import type { Venture } from "@/lib/types";

export function Hero() {
  const catalogue = useHostedCatalogue(ALL_VENTURES, true);
  const selected = catalogue.ventures[0];
  if (HOSTED_BETA && (!catalogue.ready || !selected)) {
    return (
      <section className="mx-auto flex min-h-[420px] max-w-[1240px] items-center justify-center px-6 text-center">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gold">Krishna Estates · hosted beta</p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-ink">{catalogue.error ? "The shared catalogue is unavailable" : "Loading published layouts…"}</h1>
          <p className="mt-2 text-[13px] text-ink-soft">{catalogue.error ?? "Only reviewed, published ventures appear here."}</p>
        </div>
      </section>
    );
  }
  return <HeroContent venture={selected ?? getVenture("demo-sheet")!} />;
}

function HeroContent({ venture }: { venture: Venture }) {
  const { metadata } = usePlotMetadata(venture.slug);
  const displayPlots = HOSTED_BETA ? venture.plots : withPlotMetadata(venture.plots, metadata);
  const plots = displayPlots.map((p) => projectPlot(p, "guest"));
  const counts = countByStatus(displayPlots);
  // The badge above the card describes whichever view is showing.
  const [mode, setMode] = useState<"plan" | "3d" | "actual">("plan");

  return (
    <section className="relative overflow-hidden">
      {/* paper wash */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_20%_0%,#fdfaf3_0%,transparent_60%),radial-gradient(50%_40%_at_90%_20%,#eef3ea_0%,transparent_55%)]" />

      <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1.02fr_1fr] lg:gap-12 lg:pb-20 lg:pt-16">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold-soft/50 px-2.5 py-1">
            <Sparkles size={11} className="text-gold" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7d5f22]">
              Plotted layouts · Apartments · Pune
            </span>
          </div>

          <h1 className="mt-4 font-display text-[40px] font-semibold leading-[1.02] tracking-tight text-ink sm:text-[54px]">
            Every plot on the sheet,
            <span className="block text-forest">alive and clickable.</span>
          </h1>

          <p className="mt-4 max-w-[46ch] text-[14.5px] leading-relaxed text-ink-soft">
            A layout PDF tells you nothing until you drive down and ask. Krishna Estates
            turns it into a live map — what is sold, what is under negotiation, what is
            still open, and what is actually good about each plot.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Link
              href={`/ventures/${venture.slug}`}
              className="group inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-[13.5px] font-semibold text-paper transition-colors hover:bg-forest-2"
            >
              {venture.slug === "demo-sheet" ? "Open the real layout" : "Open the layout"}
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="#how"
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-paper px-4 py-2.5 text-[13.5px] font-medium text-ink-soft transition-colors hover:bg-paper-2 hover:text-ink"
            >
              How it works
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
            {[
              "Verified by Krishna's team",
              "Owner details never public",
              "One number, start to registry",
            ].map((t) => (
              <span key={t} className="flex items-center gap-1.5 text-[11.5px] text-ink-soft">
                <ShieldCheck size={12} className="text-available" />
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* live preview */}
        <div className="relative">
          <div className="rounded-xl border border-line bg-paper p-2.5 shadow-[0_18px_50px_-24px_rgba(22,32,27,0.35)]">
            <div className="flex items-center justify-between px-1 pb-2">
              <div>
                <p className="font-display text-[15px] font-semibold leading-none text-ink">
                  {venture.name}
                </p>
                <p className="mt-1 text-[11px] text-ink-faint">{venture.location}</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-available/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-available">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-available" />
                live
              </span>
            </div>

            <VenturePreview
              venture={venture}
              plots={plots}
              selectedId={null}
              onSelect={() => {}}
              onModeChange={setMode}
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-2">
              {STATUS_ORDER.filter((s) => (counts.get(s) ?? 0) > 0).map((s) => (
                <span key={s} className="flex items-center gap-1 text-[10.5px] text-ink-soft">
                  <span
                    className="h-2 w-2 rounded-[2px]"
                    style={{ background: STATUS_META[s].color }}
                  />
                  {counts.get(s)} {STATUS_META[s].short.toLowerCase()}
                </span>
              ))}
              <Link
                href={`/ventures/${venture.slug}`}
                className="ml-auto inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-forest hover:underline"
              >
                open <MoveUpRight size={11} />
              </Link>
            </div>
          </div>

          <div className="absolute -top-8 left-1 z-10 hidden rotate-[-3deg] rounded-md border border-gold/40 bg-gold-soft px-2 py-1 shadow-sm sm:block">
            <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#7d5f22]">
              {mode === "3d"
                ? "drag to orbit the site"
                : mode === "actual"
                  ? "the sheet itself"
                  : "interactive Plan + original source"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
