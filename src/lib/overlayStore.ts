"use client";

import { useCallback, useEffect, useState } from "react";
import { validPolygon } from "./geometryPolicy";
import { HOSTED_BETA } from "./hostedConfig";
import { useRole } from "@/components/RoleContext";
import type { Point } from "./types";

export { validPolygon } from "./geometryPolicy";

/**
 * Local-only geometry store for the prototype's manual tracing editor.
 * Hosted mode uses the same hook API but persists Admin drafts through the
 * server; visitor previews never read or write these draft endpoints.
 */
export type OverlayGeometry = Record<string, Point[]>;

const EVENT = "kp-overlay-change";
const VERSION = 2;

function keyFor(slug: string) {
  return `kp.overlay.${slug}`;
}

function read(slug: string): OverlayGeometry {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(keyFor(slug));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { version?: number; plots?: unknown };
    if (parsed.version !== VERSION || !parsed.plots || typeof parsed.plots !== "object") return {};
    const result: OverlayGeometry = {};
    for (const [id, poly] of Object.entries(parsed.plots)) {
      if (validPolygon(poly)) result[id] = poly;
    }
    return result;
  } catch {
    return {};
  }
}

function notify(slug: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { slug } }));
}

export function writePlot(slug: string, plotId: string, poly: Point[]) {
  if (!validPolygon(poly)) throw new Error("A plot needs at least three valid corners.");
  const next = { ...read(slug), [plotId]: poly };
  window.localStorage.setItem(
    keyFor(slug),
    JSON.stringify({ version: VERSION, savedAt: new Date().toISOString(), plots: next }),
  );
  notify(slug);
}

export function removePlot(slug: string, plotId: string) {
  const next = read(slug);
  delete next[plotId];
  window.localStorage.setItem(
    keyFor(slug),
    JSON.stringify({ version: VERSION, savedAt: new Date().toISOString(), plots: next }),
  );
  notify(slug);
}

export function clearPlots(slug: string) {
  window.localStorage.removeItem(keyFor(slug));
  notify(slug);
}

type DraftResponse = { geometry: OverlayGeometry };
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

export function useOverlayGeometry(slug: string, options: Options = {}) {
  const { role, ready: roleReady } = useRole();
  const staff = options.staff === true;
  const [geometry, setGeometry] = useState<OverlayGeometry>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!HOSTED_BETA) {
      const load = () => {
        setGeometry(read(slug));
        setReady(true);
      };
      load();
      const onChange = (event: Event) => {
        const detail = (event as CustomEvent<{ slug?: string }>).detail;
        if (detail?.slug === slug) load();
      };
      const onStorage = (event: StorageEvent) => {
        if (event.key === keyFor(slug)) load();
      };
      window.addEventListener(EVENT, onChange);
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener(EVENT, onChange);
        window.removeEventListener("storage", onStorage);
      };
    }

    if (!roleReady) return;
    if (!staff || role !== "admin") {
      setGeometry({});
      setReady(true);
      return;
    }
    let active = true;
    setReady(false);
    draftRequest(slug, { method: "GET", headers: {} })
      .then((data) => { if (active) { setGeometry(data.geometry ?? {}); setReady(true); } })
      .catch(() => { if (active) { setGeometry({}); setReady(true); } });
    return () => { active = false; };
  }, [slug, staff, role, roleReady]);

  const savePlot = useCallback((plotId: string, poly: Point[]): void | Promise<void> => {
    if (!HOSTED_BETA) {
      writePlot(slug, plotId, poly);
      setGeometry(read(slug));
      return;
    }
    if (!staff || role !== "admin") return Promise.reject(new Error("Admin login is required to save a shared overlay."));
    if (!validPolygon(poly)) return Promise.reject(new Error("A plot needs at least three valid corners."));
    return draftRequest(slug, { method: "POST", body: JSON.stringify({ domain: "geometry", plotId, points: poly }) })
      .then((data) => { setGeometry(data.geometry ?? {}); });
  }, [slug, staff, role]);

  const savePlots = useCallback((items: { plotId: string; points: Point[] }[]): void | Promise<void> => {
    if (items.length < 1 || items.length > 200 || items.some((item) => !validPolygon(item.points))) {
      return Promise.reject(new Error("Smart Grid needs between 1 and 200 valid plot outlines."));
    }
    if (!HOSTED_BETA) {
      for (const item of items) writePlot(slug, item.plotId, item.points);
      setGeometry(read(slug));
      return;
    }
    if (!staff || role !== "admin") return Promise.reject(new Error("Admin login is required to save Smart Grid suggestions."));
    return draftRequest(slug, { method: "POST", body: JSON.stringify({ domain: "geometry_batch", items }) })
      .then((data) => { setGeometry(data.geometry ?? {}); });
  }, [slug, staff, role]);

  const resetPlot = useCallback((plotId: string): void | Promise<void> => {
    if (!HOSTED_BETA) {
      removePlot(slug, plotId);
      setGeometry(read(slug));
      return;
    }
    if (!staff || role !== "admin") return Promise.reject(new Error("Admin login is required to reset a shared overlay."));
    return draftRequest(slug, { method: "DELETE", body: JSON.stringify({ domain: "geometry", plotId }) })
      .then((data) => { setGeometry(data.geometry ?? {}); });
  }, [slug, staff, role]);

  const resetAll = useCallback((): void | Promise<void> => {
    if (!HOSTED_BETA) {
      clearPlots(slug);
      setGeometry({});
      return;
    }
    if (!staff || role !== "admin") return Promise.reject(new Error("Admin login is required to reset shared overlays."));
    return draftRequest(slug, { method: "DELETE", body: JSON.stringify({ domain: "geometry", all: true }) })
      .then((data) => { setGeometry(data.geometry ?? {}); });
  }, [slug, staff, role]);

  return { geometry, ready, savePlot, savePlots, resetPlot, resetAll };
}

/** Replace or clear outlines without mutating the source venture. */
export function withOverlayGeometry<T extends { id: string; poly: Point[] }>(
  plots: T[],
  geometry: OverlayGeometry,
  manualOnly = false,
): T[] {
  return plots.map((plot) => {
    const draft = geometry[plot.id];
    if (draft) return { ...plot, poly: draft };
    // Manual source records stay blank until an Admin overlay exists. Never
    // fall back to a generated polygon for a real sheet.
    return manualOnly ? { ...plot, poly: [] } : plot;
  });
}
