"use client";

import { useCallback, useEffect, useState } from "react";
import { HOSTED_BETA } from "./hostedConfig";
import { useRole } from "@/components/RoleContext";
import type { Plot, PlotStatus } from "./types";

/** Public/display metadata only; owner records never enter this draft type. */
export type PlotMetadataDraft = {
  label?: string;
  areaSqft?: number | null;
  dims?: string | null;
  facing?: string | null;
  corner?: boolean;
  status?: PlotStatus;
  features?: string[];
  priceBand?: string | null;
  exactPrice?: string | null;
  listedOn?: string | null;
  updatedDaysAgo?: number;
};

export type PlotMetadataDrafts = Record<string, PlotMetadataDraft>;

const EVENT = "kp-plot-metadata-change";
const VERSION = 1;
const STATUSES: PlotStatus[] = ["available", "sale_in_progress", "sold", "on_hold", "under_construction"];

function keyFor(slug: string) {
  return `kp.plot-metadata.${slug}`;
}

function text(value: unknown, max: number): string | null | undefined {
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  return value.trim().slice(0, max);
}

function numberValue(value: unknown, integer = false): number | null | undefined {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return undefined;
  return integer ? Math.round(value) : value;
}

function sanitize(value: unknown): PlotMetadataDraft | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const out: PlotMetadataDraft = {};
  const label = text(input.label, 40);
  if (label) out.label = label;
  const area = numberValue(input.areaSqft);
  if (area !== undefined) out.areaSqft = area;
  const updated = numberValue(input.updatedDaysAgo, true);
  if (updated !== undefined && updated !== null) out.updatedDaysAgo = updated;
  for (const field of ["dims", "facing", "priceBand", "exactPrice", "listedOn"] as const) {
    const value = text(input[field], field === "dims" ? 100 : 160);
    if (value !== undefined) out[field] = value;
  }
  if (typeof input.corner === "boolean") out.corner = input.corner;
  if (typeof input.status === "string" && STATUSES.includes(input.status as PlotStatus)) out.status = input.status as PlotStatus;
  if (Array.isArray(input.features)) {
    out.features = input.features.filter((feature): feature is string => typeof feature === "string").map((feature) => feature.trim().slice(0, 120)).filter(Boolean).slice(0, 5);
  }
  return Object.keys(out).length > 0 ? out : null;
}

function read(slug: string): PlotMetadataDrafts {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(keyFor(slug));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { version?: number; plots?: unknown };
    if (parsed.version !== VERSION || !parsed.plots || typeof parsed.plots !== "object") return {};
    const result: PlotMetadataDrafts = {};
    for (const [id, value] of Object.entries(parsed.plots)) {
      const draft = sanitize(value);
      if (draft) result[id] = draft;
    }
    return result;
  } catch {
    return {};
  }
}

function notify(slug: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { slug } }));
}

export function writePlotMetadata(slug: string, plotId: string, value: PlotMetadataDraft) {
  const draft = sanitize(value);
  if (!draft?.label) throw new Error("Plot name or number is required.");
  if (draft.features && (draft.features.length > 5 || draft.features.some((f) => f.length > 120))) throw new Error("Use up to five site notes, with no more than 120 characters each.");
  const next = { ...read(slug), [plotId]: draft };
  window.localStorage.setItem(keyFor(slug), JSON.stringify({ version: VERSION, savedAt: new Date().toISOString(), plots: next }));
  notify(slug);
}

export function removePlotMetadata(slug: string, plotId: string) {
  const next = read(slug);
  delete next[plotId];
  window.localStorage.setItem(keyFor(slug), JSON.stringify({ version: VERSION, savedAt: new Date().toISOString(), plots: next }));
  notify(slug);
}

type DraftResponse = { metadata: PlotMetadataDrafts };
type Options = { staff?: boolean };

async function draftRequest(slug: string, init: RequestInit): Promise<DraftResponse> {
  const response = await fetch(`/api/beta/drafts/${encodeURIComponent(slug)}`, {
    ...init,
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const data = await response.json() as DraftResponse & { error?: string };
  if (!response.ok) throw new Error(data.error || "The shared draft could not be saved.");
  if (init.method && init.method !== "GET") window.dispatchEvent(new CustomEvent("kp-hosted-draft-change", { detail: { slug } }));
  return data;
}

export function usePlotMetadata(slug: string, options: Options = {}) {
  const { role, ready: roleReady } = useRole();
  const staff = options.staff === true;
  const [metadata, setMetadata] = useState<PlotMetadataDrafts>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!HOSTED_BETA) {
      const load = () => { setMetadata(read(slug)); setReady(true); };
      load();
      const onChange = (event: Event) => {
        const detail = (event as CustomEvent<{ slug?: string }>).detail;
        if (detail?.slug === slug) load();
      };
      const onStorage = (event: StorageEvent) => { if (event.key === keyFor(slug)) load(); };
      window.addEventListener(EVENT, onChange);
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener(EVENT, onChange);
        window.removeEventListener("storage", onStorage);
      };
    }
    if (!roleReady) return;
    if (!staff || role !== "admin") {
      setMetadata({});
      setReady(true);
      return;
    }
    let active = true;
    setReady(false);
    draftRequest(slug, { method: "GET", headers: {} })
      .then((data) => { if (active) { setMetadata(data.metadata ?? {}); setReady(true); } })
      .catch(() => { if (active) { setMetadata({}); setReady(true); } });
    return () => { active = false; };
  }, [slug, staff, role, roleReady]);

  const saveMetadata = useCallback((plotId: string, value: PlotMetadataDraft): void | Promise<void> => {
    if (!HOSTED_BETA) {
      writePlotMetadata(slug, plotId, value);
      setMetadata(read(slug));
      return;
    }
    if (!staff || role !== "admin") return Promise.reject(new Error("Admin login is required to save shared plot details."));
    return draftRequest(slug, { method: "POST", body: JSON.stringify({ domain: "metadata", plotId, value }) })
      .then((data) => { setMetadata(data.metadata ?? {}); });
  }, [slug, staff, role]);

  const resetMetadata = useCallback((plotId: string): void | Promise<void> => {
    if (!HOSTED_BETA) {
      removePlotMetadata(slug, plotId);
      setMetadata(read(slug));
      return;
    }
    if (!staff || role !== "admin") return Promise.reject(new Error("Admin login is required to reset shared plot details."));
    return draftRequest(slug, { method: "DELETE", body: JSON.stringify({ domain: "metadata", plotId }) })
      .then((data) => { setMetadata(data.metadata ?? {}); });
  }, [slug, staff, role]);

  return { metadata, ready, saveMetadata, resetMetadata };
}

/** Apply display drafts to cloned plot records before projectPlot(). */
export function withPlotMetadata<T extends { id: string }>(plots: T[], drafts: PlotMetadataDrafts): T[] {
  return plots.map((plot) => {
    const draft = drafts[plot.id];
    if (!draft) return plot;
    const next = { ...plot } as T & PlotMetadataDraft;
    if (draft.label !== undefined) next.label = draft.label;
    if (draft.areaSqft !== undefined) next.areaSqft = draft.areaSqft ?? undefined;
    if (draft.dims !== undefined) next.dims = draft.dims || undefined;
    if (draft.facing !== undefined) next.facing = draft.facing || undefined;
    if (draft.corner !== undefined) next.corner = draft.corner;
    if (draft.status !== undefined) next.status = draft.status;
    if (draft.features !== undefined) next.features = [...draft.features];
    if (draft.priceBand !== undefined) next.priceBand = draft.priceBand || undefined;
    if (draft.exactPrice !== undefined) next.exactPrice = draft.exactPrice || undefined;
    if (draft.listedOn !== undefined) next.listedOn = draft.listedOn || undefined;
    if (draft.updatedDaysAgo !== undefined) next.updatedDaysAgo = draft.updatedDaysAgo;
    return next;
  });
}

export type PlotWithMetadata = Plot;
