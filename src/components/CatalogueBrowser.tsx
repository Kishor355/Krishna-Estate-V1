"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Building2, Loader2, Map, Search, SlidersHorizontal } from "lucide-react";
import { VentureCard } from "./VentureCard";
import { ALL_VENTURES } from "@/lib/plans";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import type { Venture, VentureKind } from "@/lib/types";

type CatalogueResponse = {
  ventures: Venture[];
  total: number;
  totalPublished: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export function CatalogueBrowser() {
  const [ventures, setVentures] = useState<Venture[]>(HOSTED_BETA ? [] : ALL_VENTURES);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(HOSTED_BETA ? 0 : ALL_VENTURES.length);
  const [totalPublished, setTotalPublished] = useState(total);
  const [totalPages, setTotalPages] = useState(1);
  const [ready, setReady] = useState(!HOSTED_BETA);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setReady(false); setError(null);
    if (!HOSTED_BETA) {
      const needle = search.trim().toLowerCase();
      const filtered = ALL_VENTURES.filter((venture) => (!kind || venture.kind === kind) && (!needle || `${venture.name} ${venture.location} ${venture.city}`.toLowerCase().includes(needle)));
      const pages = Math.max(1, Math.ceil(filtered.length / 12));
      const current = Math.min(page, pages);
      setVentures(filtered.slice((current - 1) * 12, current * 12));
      setTotal(filtered.length); setTotalPublished(ALL_VENTURES.length); setTotalPages(pages);
      if (current !== page) setPage(current);
      setReady(true);
      return () => { active = false; };
    }
    const params = new URLSearchParams({ page: String(page), pageSize: "12" });
    if (search) params.set("search", search);
    if (kind) params.set("kind", kind);
    fetch(`/api/beta/ventures?${params}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json() as CatalogueResponse & { error?: string };
        if (!response.ok) throw new Error(data.error || "The catalogue could not be loaded.");
        if (!active) return;
        setVentures(data.ventures ?? []); setTotal(data.total ?? 0); setTotalPublished(data.totalPublished ?? 0); setTotalPages(data.totalPages ?? 1);
        if (data.page && data.page !== page) setPage(data.page);
        setReady(true);
      })
      .catch((reason: unknown) => { if (active) { setError(reason instanceof Error ? reason.message : "The catalogue could not be loaded."); setReady(true); } });
    return () => { active = false; };
  }, [page, search, kind]);

  const submit = (event: FormEvent) => { event.preventDefault(); setPage(1); setSearch(query.trim()); };
  const chooseKind = (value: string) => { setPage(1); setKind(value); };

  return (
    <main data-testid="catalogue-page" className="min-h-[70vh] bg-paper-2/25 pb-16">
      <section className="border-b border-line bg-paper">
        <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Krishna Estates · Catalogue</p>
              <h1 className="mt-2 font-display text-[38px] font-semibold leading-tight tracking-tight text-ink sm:text-[48px]">Find your layout.<br /><span className="text-forest">Explore every detail.</span></h1>
              <p className="mt-3 max-w-[58ch] text-[14px] leading-relaxed text-ink-soft">Browse every published layout, compare interactive Plans and 3D views, and check the original source before you enquire.</p>
            </div>
            <div className="rounded-2xl border border-forest/15 bg-forest-3/45 px-5 py-4"><p className="font-display text-[30px] font-semibold leading-none text-forest">{totalPublished}</p><p className="mt-1 text-[11px] font-semibold text-ink-soft">Published layout{totalPublished === 1 ? "" : "s"}</p></div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-6">
        <div className="rounded-2xl border border-line bg-paper p-3 shadow-[0_14px_40px_-34px_rgba(22,32,27,0.5)] sm:p-4">
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1"><Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" /><span className="sr-only">Search published layouts</span><input data-testid="catalogue-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by layout, locality or city…" className="w-full rounded-xl border border-line bg-paper-2/35 py-3 pl-10 pr-3 text-[13px] outline-none focus:border-forest focus:bg-paper" /></label>
            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-[12.5px] font-semibold text-paper hover:bg-forest-2"><Search size={14} /> Search layouts</button>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line-soft pt-3"><SlidersHorizontal size={13} className="mr-1 text-ink-faint" />{[{ value: "", label: "All types", icon: Map }, { value: "land", label: "Plotted land", icon: Map }, { value: "apartment", label: "Apartments", icon: Building2 }, { value: "mixed", label: "Mixed use", icon: LayersIcon }].map((option) => <button key={option.value} type="button" onClick={() => chooseKind(option.value)} className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${kind === option.value ? "bg-forest text-paper" : "bg-paper-2/60 text-ink-soft hover:bg-forest-3/50 hover:text-forest"}`}>{option.label}</button>)}</div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3"><p className="text-[12px] text-ink-soft">{search || kind ? <><strong className="text-ink">{total}</strong> matching layout{total === 1 ? "" : "s"}</> : <>Showing <strong className="text-ink">{total}</strong> published layout{total === 1 ? "" : "s"}</>}</p>{(search || kind) && <button type="button" onClick={() => { setQuery(""); setSearch(""); setKind(""); setPage(1); }} className="text-[11.5px] font-semibold text-forest hover:underline">Clear filters</button>}</div>

        {error ? <div className="mt-5 rounded-xl border border-clay/25 bg-clay/5 p-8 text-center text-[13px] text-clay" role="alert">{error}</div> : !ready && ventures.length === 0 ? <div className="flex items-center justify-center gap-2 py-20 text-[13px] text-ink-soft"><Loader2 size={17} className="animate-spin" /> Loading published layouts…</div> : ventures.length === 0 ? <div className="mt-5 rounded-2xl border border-dashed border-line bg-paper px-5 py-16 text-center"><Search className="mx-auto text-ink-faint" size={25} /><h2 className="mt-3 font-display text-xl font-semibold text-ink">No layouts found</h2><p className="mt-1 text-[12.5px] text-ink-soft">Try a different location or clear the filters.</p></div> : (
          <div className={`mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3 ${!ready ? "pointer-events-none opacity-50" : ""}`}>{ventures.map((venture) => <div data-testid="catalogue-card" key={venture.slug}><VentureCard venture={venture} /></div>)}</div>
        )}

        {totalPages > 1 && <div className="mt-8 flex items-center justify-center gap-3"><button type="button" disabled={page <= 1} onClick={() => setPage((old) => Math.max(1, old - 1))} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-2 text-[12px] font-semibold text-ink-soft disabled:opacity-40"><ArrowLeft size={13} /> Previous</button><span className="font-mono text-[11px] text-ink-soft">Page {page} of {totalPages}</span><button type="button" disabled={page >= totalPages} onClick={() => setPage((old) => Math.min(totalPages, old + 1))} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-2 text-[12px] font-semibold text-ink-soft disabled:opacity-40">Next <ArrowRight size={13} /></button></div>}
      </section>
    </main>
  );
}

function LayersIcon() { return <Map />; }
