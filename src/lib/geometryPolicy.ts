import type { Plot, Point, Venture } from "./types";

export type GeometryAccess = {
  manualOnly: boolean;
  supported: boolean;
  can3D: boolean;
  partial: boolean;
  reason: string;
  progress: ReturnType<typeof overlayProgress>;
};

/**
 * Geometry policy shared by the full page, homepage previews and editors.
 *
 * A real PDF/photo sheet is manual-only by default. The explicit flag also
 * protects a future sheet-backed venture if its data model changes. Fictional
 * ventures without a source sheet may keep hand-authored sample geometry.
 */
export function requiresManualOverlay(
  venture: Pick<Venture, "sheetImage" | "manualOverlayOnly">,
): boolean {
  return venture.manualOverlayOnly === true || Boolean(venture.sheetImage);
}

export function validPoint(value: unknown): value is Point {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1)
  );
}

/** Basic render-safety validation, not a survey or geometry-correctness test. */
export const MAX_POLYGON_POINTS = 256;

export function validPolygon(value: unknown): value is Point[] {
  if (!Array.isArray(value) || value.length < 3 || value.length > MAX_POLYGON_POINTS || !value.every(validPoint)) {
    return false;
  }
  let area = 0;
  for (let i = 0; i < value.length; i += 1) {
    const a = value[i];
    const b = value[(i + 1) % value.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(area / 2) > 0.000001;
}

export function hasPlotOutline(plot: Pick<Plot, "poly">): boolean {
  return validPolygon(plot.poly);
}

export function overlayProgress(plots: Pick<Plot, "poly">[]) {
  const total = plots.length;
  const traced = plots.filter(hasPlotOutline).length;
  return {
    total,
    traced,
    missing: total - traced,
    hasAny: traced > 0,
    complete: total > 0 && traced === total,
  };
}

/**
 * One 3D availability decision for full pages, cards and direct links.
 * Admin may inspect a partial manual draft; visitor surfaces require a complete
 * draft. Production publication is a separate backend gate, not claimed here.
 */
export function get3DAccess(
  venture: Pick<Venture, "kind" | "sheetImage" | "manualOverlayOnly">,
  plots: Pick<Plot, "poly">[],
  adminPreview = false,
): GeometryAccess {
  const manualOnly = requiresManualOverlay(venture);
  const supported = venture.kind === "land";
  const progress = overlayProgress(plots);
  const partial = manualOnly && progress.hasAny && !progress.complete;
  const can3D = supported && progress.hasAny && (
    !manualOnly || (adminPreview ? true : progress.complete)
  );

  let reason = "Walk around the site in 3D";
  if (!supported) reason = "3D is currently available for plotted land layouts.";
  else if (!progress.hasAny) {
    reason = manualOnly
      ? adminPreview ? "3D locked — save at least one plot overlay or reviewed Smart Grid suggestion first." : "3D becomes available when the interactive Plan is ready."
      : "3D is unavailable until this layout has drawable plot geometry.";
  } else if (partial && !adminPreview) {
    reason = `3D becomes available when all ${progress.total} interactive plots are ready.`;
  } else if (partial) {
    reason = `Partial working Plan — ${progress.traced}/${progress.total} saved outlines.`;
  } else if (manualOnly) {
    reason = adminPreview ? "3D uses the complete working Plan; review and publication remain separate." : "Explore this layout in interactive 3D.";
  }

  return { manualOnly, supported, can3D, partial, reason, progress };
}
