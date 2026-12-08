"use client";

import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { VenturePreview } from "./VenturePreview";
import { projectPlot } from "@/lib/disclosure";
import { STATUS_META, countByStatus } from "@/lib/status";
import type { Venture } from "@/lib/types";
import { usePlotMetadata, withPlotMetadata } from "@/lib/plotMetadataStore";
import { HOSTED_BETA } from "@/lib/hostedConfig";

export function VentureCard({ venture }: { venture: Venture }) {
  const { metadata } = usePlotMetadata(venture.slug);
  const displayPlots = HOSTED_BETA ? venture.plots : withPlotMetadata(venture.plots, metadata);
  const counts = countByStatus(displayPlots);
  const total =
    venture.kind === "apartment"
      ? venture.plots.length / (venture.floors ?? 1)
      : venture.plots.length;

  const planPlots = displayPlots
    .filter((p) => !venture.floors || p.floor === 1)
    .map((p) => projectPlot(p, "guest"));

  return (
    <div className="group flex flex-col rounded-xl border border-line bg-paper p-3 transition-all hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-[0_16px_40px_-24px_rgba(22,32,27,0.4)]">
      <VenturePreview
        venture={venture}
        plots={planPlots}
        selectedId={null}
        onSelect={() => {}}
      />

      <Link href={`/ventures/${venture.slug}`} className="block">
        <div className="flex items-start justify-between gap-3 px-1 pb-1 pt-3">
          <div>
            <h3 className="font-display text-[19px] font-semibold leading-tight text-ink">
              {venture.name}
            </h3>
            <p className="mt-1 flex items-center gap-1 text-[12px] text-ink-soft">
              <MapPin size={11} className="text-gold" />
              {venture.location}
            </p>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
              {(["available", "sale_in_progress", "sold"] as const).map((s) => (
                <span
                  key={s}
                  className="flex items-center gap-1 text-[11px] text-ink-soft"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: STATUS_META[s].color }}
                  />
                  {counts.get(s) ?? 0} {STATUS_META[s].short.toLowerCase()}
                </span>
              ))}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div className="font-display text-[24px] font-semibold leading-none text-forest">
              {total}
            </div>
            <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-faint">
              {venture.kind === "apartment" ? "units / floor" : "plots"}
            </div>
          </div>
        </div>
        <div className="mt-1 flex items-center gap-1 px-1 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-forest sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
          Open interactive plan <ArrowRight size={11} />
        </div>
      </Link>
    </div>
  );
}
