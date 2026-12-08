"use client";

import { useEffect, useId, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { PlanMap } from "./PlanMap";
import { ActualPlan } from "./ActualPlan";
import { ViewToggle, type ViewMode } from "./ViewToggle";
import LoadingMap from "./LoadingMap";
import { announce3D, onOther3D } from "@/lib/only3d";
import { useOverlayGeometry, withOverlayGeometry } from "@/lib/overlayStore";
import { usePlotMetadata } from "@/lib/plotMetadataStore";
import { get3DAccess, hasPlotOutline, requiresManualOverlay } from "@/lib/geometryPolicy";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import type { ProjectedPlot } from "@/lib/disclosure";
import type { Venture } from "@/lib/types";

// three.js only downloads the first time somebody taps 3D.
const PlotScene3D = dynamic(() => import("./PlotScene3D"), {
  ssr: false,
  loading: () => <LoadingMap label="Building site…" />,
});

/** Shared Plan / 3D / Actual preview used by the hero and every venture card. */
export function VenturePreview({
  venture,
  plots,
  selectedId,
  onSelect,
  size = "sm",
  className = "",
  onModeChange,
}: {
  venture: Venture;
  plots: ProjectedPlot[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  size?: "sm" | "md";
  className?: string;
  onModeChange?: (m: ViewMode) => void;
}) {
  const [mode, setMode] = useState<ViewMode>("plan");
  const instance = useId();
  const { geometry } = useOverlayGeometry(venture.slug);
  const { metadata } = usePlotMetadata(venture.slug);
  const manualOnly = requiresManualOverlay(venture);
  const livePlots = useMemo(
    () => HOSTED_BETA ? plots : withOverlayGeometry(plots, geometry, manualOnly),
    [plots, geometry, manualOnly],
  );
  // Homepage previews are visitor-facing, even when an Admin role is selected
  // elsewhere. Partial local drafts must not look like a complete public site.
  const access = get3DAccess(venture, livePlots, false);
  const drawablePlots = useMemo(() => livePlots.filter(hasPlotOutline), [livePlots]);
  const active: ViewMode = mode === "3d" && !access.can3D ? "plan" : mode;

  useEffect(() => onOther3D(instance, () => setMode((m) => (m === "3d" ? "plan" : m))), [instance]);

  const change = (m: ViewMode) => {
    if (m === "3d") {
      if (!access.can3D) return;
      announce3D(instance);
    }
    setMode(m);
    onModeChange?.(m);
  };

  const geometryBadge = manualOnly
    ? access.progress.hasAny
      ? access.partial
        ? `3D locked · ${access.progress.missing} plots in preparation`
        : HOSTED_BETA ? "Interactive Plan · reviewed release" : "Interactive draft · this device"
      : "3D locked · Plan in preparation"
    : null;
  const hasLocalDetails = !HOSTED_BETA && Object.keys(metadata).length > 0;

  return (
    <div className={`relative ${className}`}>
      {active === "actual" ? (
        <ActualPlan venture={venture} compact />
      ) : active === "3d" ? (
        <PlotScene3D
          venture={venture}
          plots={drawablePlots}
          selectedId={selectedId}
          onSelect={onSelect}
          compact
          overlayLabel={manualOnly ? `${access.progress.traced}/${access.progress.total} interactive plots` : undefined}
        />
      ) : (
        <PlanMap
          venture={venture}
          plots={livePlots}
          selectedId={selectedId}
          onSelect={onSelect}
          compact
        />
      )}

      <ViewToggle
        mode={active}
        onChange={change}
        size={size}
        show3d={access.supported}
        disable3d={!access.can3D}
        disabled3dReason={access.reason}
        className="absolute left-2 top-2 z-10"
      />
      {(geometryBadge || hasLocalDetails) && (
        <div
          data-testid="preview-geometry-state"
          className="pointer-events-none absolute right-2 top-2 z-10 max-w-[58%] rounded border border-line/80 bg-paper/90 px-1.5 py-1 text-right font-mono text-[8.5px] uppercase leading-tight tracking-[0.06em] text-ink-soft shadow-sm"
        >
          {geometryBadge}
          {geometryBadge && hasLocalDetails && <span className="mx-1">·</span>}
          {hasLocalDetails && <span>Local details · this device</span>}
        </div>
      )}
    </div>
  );
}
