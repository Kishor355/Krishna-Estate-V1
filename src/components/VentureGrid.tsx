"use client";

import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { VentureCard } from "./VentureCard";
import { useHostedCatalogue } from "@/lib/hostedClient";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import { ALL_VENTURES } from "@/lib/plans";

export function VentureGrid() {
  const { ventures, totalPublished, ready, error } = useHostedCatalogue(ALL_VENTURES, true);
  if (HOSTED_BETA && !ready) return <div className="mt-7 rounded-xl border border-line bg-paper p-8 text-center text-[13px] text-ink-soft">Loading featured layouts…</div>;
  if (HOSTED_BETA && error) return <div className="mt-7 rounded-xl border border-clay/25 bg-clay/5 p-5 text-[13px] text-ink-soft">{error}</div>;

  return (
    <>
      {ventures.length === 0 ? (
        <div className="mt-7 rounded-xl border border-dashed border-line bg-paper p-8 text-center text-[13px] text-ink-soft">No featured layouts are available right now. Browse the full catalogue for every published layout.</div>
      ) : (
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          {ventures.map((venture) => <VentureCard key={venture.slug} venture={venture} />)}
        </div>
      )}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper px-4 py-3.5">
        <div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest-3 text-forest"><LayoutGrid size={15} /></span><div><p className="text-[12.5px] font-semibold text-ink">Looking for something else?</p><p className="text-[11px] text-ink-soft">Search all {totalPublished} published layout{totalPublished === 1 ? "" : "s"} in one place.</p></div></div>
        <Link href="/ventures" className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-4 py-2.5 text-[12px] font-semibold text-paper hover:bg-forest-2">View all layouts <ArrowRight size={13} /></Link>
      </div>
    </>
  );
}
