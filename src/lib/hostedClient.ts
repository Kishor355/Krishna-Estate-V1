"use client";

import { useEffect, useState } from "react";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import type { Role, Venture } from "@/lib/types";

export type HostedVentureResponse = {
  venture: Venture;
  releaseId: string;
  releaseState: string;
  releaseVersion: number;
};

type Options = { publicOnly?: boolean };

export function useHostedVenture(initial: Venture, role: Role, roleReady: boolean, options: Options = {}) {
  const [venture, setVenture] = useState<Venture | null>(HOSTED_BETA ? null : initial);
  const [release, setRelease] = useState<Omit<HostedVentureResponse, "venture"> | null>(null);
  const [ready, setReady] = useState(!HOSTED_BETA);
  const [error, setError] = useState<string | null>(null);
  const publicOnly = Boolean(options.publicOnly);

  useEffect(() => {
    if (!HOSTED_BETA) {
      setVenture(initial);
      setReady(true);
      return;
    }
    if (!roleReady) return;
    let active = true;
    const suffix = publicOnly ? "?public=1" : "";
    const load = () => {
      setReady(false);
      setError(null);
      setVenture(null);
      fetch(`/api/beta/ventures/${encodeURIComponent(initial.slug)}${suffix}`, { cache: "no-store" })
        .then(async (response) => {
          if (response.status === 404) return null;
          if (!response.ok) throw new Error("The hosted venture could not be loaded.");
          return await response.json() as HostedVentureResponse;
        })
        .then((data) => {
          if (!active) return;
          setVenture(data?.venture ?? null);
          setRelease(data ? { releaseId: data.releaseId, releaseState: data.releaseState, releaseVersion: data.releaseVersion } : null);
          setReady(true);
        })
        .catch((reason: unknown) => {
          if (!active) return;
          setError(reason instanceof Error ? reason.message : "The hosted venture could not be loaded.");
          setReady(true);
        });
    };
    load();
    const onReleaseChange = (event: Event) => {
      const detail = (event as CustomEvent<{ slug?: string }>).detail;
      if (detail?.slug === initial.slug) load();
    };
    window.addEventListener("kp-hosted-release-change", onReleaseChange);
    return () => { active = false; window.removeEventListener("kp-hosted-release-change", onReleaseChange); };
  }, [initial, role, roleReady, publicOnly]);

  return { venture: HOSTED_BETA ? venture : initial, release, ready: HOSTED_BETA ? ready : true, error: HOSTED_BETA ? error : null };
}

export type HostedReleaseState = {
  releaseId: string;
  releaseState: string;
  releaseVersion: number;
};

export function useHostedRelease(slug: string, role: Role, roleReady: boolean) {
  const [release, setRelease] = useState<HostedReleaseState | null>(null);
  const [ready, setReady] = useState(!HOSTED_BETA);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!HOSTED_BETA || !roleReady || role !== "admin") return;
    let active = true;
    const load = () => {
      setReady(false);
      fetch(`/api/beta/drafts/${encodeURIComponent(slug)}`, { cache: "no-store" })
        .then(async (response) => {
          const data = await response.json() as HostedReleaseState & { error?: string };
          if (!response.ok) throw new Error(data.error || "The release state could not be loaded.");
          if (active) { setRelease(data); setReady(true); }
        })
        .catch((reason: unknown) => {
          if (active) { setMessage(reason instanceof Error ? reason.message : "The release state could not be loaded."); setReady(true); }
        });
    };
    load();
    const onDraftChange = (event: Event) => {
      const detail = (event as CustomEvent<{ slug?: string }>).detail;
      if (detail?.slug === slug) load();
    };
    window.addEventListener("kp-hosted-draft-change", onDraftChange);
    return () => { active = false; window.removeEventListener("kp-hosted-draft-change", onDraftChange); };
  }, [slug, role, roleReady]);

  const run = async (action: "submit" | "approve" | "reject" | "publish") => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/beta/releases/${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json() as HostedReleaseState & { error?: string };
      if (!response.ok) throw new Error(data.error || "The review action was not completed.");
      setRelease({ releaseId: data.releaseId, releaseState: data.releaseState, releaseVersion: data.releaseVersion });
      setMessage(action === "publish" ? "Published. The public catalogue now uses this reviewed release." : `Release ${data.releaseState.replace("_", " ")}.`);
      window.dispatchEvent(new CustomEvent("kp-hosted-release-change", { detail: { slug } }));
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "The review action was not completed.");
    } finally {
      setBusy(false);
    }
  };

  return { release, ready: HOSTED_BETA ? ready : true, busy, message, run };
}

export function useHostedCatalogue(fallback: Venture[], homepageOnly = false) {
  const [ventures, setVentures] = useState<Venture[]>(HOSTED_BETA ? [] : fallback);
  const [totalPublished, setTotalPublished] = useState(HOSTED_BETA ? 0 : fallback.length);
  const [ready, setReady] = useState(!HOSTED_BETA);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!HOSTED_BETA) {
      setVentures(fallback);
      setTotalPublished(fallback.length);
      setReady(true);
      return;
    }
    let active = true;
    setReady(false);
    setError(null);
    fetch(homepageOnly ? "/api/beta/ventures?homepage=1" : "/api/beta/ventures", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("The hosted catalogue could not be loaded.");
        return await response.json() as { ventures: Venture[]; totalPublished?: number };
      })
      .then((data) => {
        if (!active) return;
        setVentures(data.ventures);
        setTotalPublished(data.totalPublished ?? data.ventures.length);
        setReady(true);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "The hosted catalogue could not be loaded.");
        setReady(true);
      });
    return () => { active = false; };
  }, [fallback, homepageOnly]);

  return {
    ventures: HOSTED_BETA ? ventures : fallback,
    totalPublished: HOSTED_BETA ? totalPublished : fallback.length,
    ready: HOSTED_BETA ? ready : true,
    error: HOSTED_BETA ? error : null,
  };
}
