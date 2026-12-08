import type { PlotStatus, Venture } from "./types";
import records from "./generated/layout-records.json";

/**
 * "Plot Layout" — the real sheet Krishna supplied as a vector PDF (12 Feb 2025,
 * Cori Architects).
 *
 * The runtime record source contains labels and printed metadata only. PDF
 * vector paths are intentionally not imported as plot geometry: every real
 * source-sheet layout starts with an empty polygon and waits for Admin tracing.
 * `layout-records.json` is a transcription aid for the prototype, not a claim
 * that the records have been reviewed or published.
 */

type GenPlot = {
  id: string;
  label: string;
  kind: string | null;
  dim: string | null;
  dimsFt: [number, number] | null;
  printedSqft: number | null;
  nominalSqft: number | null;
};

const GEN = (records as unknown as { plots: GenPlot[] }).plots;

/* ---------------------------------------------------------------- statuses */

/** Statuses are INVENTED for the prototype; the drawing does not show sales. */
function statusFor(i: number): PlotStatus {
  const pattern: PlotStatus[] = [
    "available", "available", "sold", "available", "sale_in_progress",
    "available", "sold", "available", "available", "on_hold",
    "available", "sale_in_progress", "available",
  ];
  return pattern[i % pattern.length];
}

const FACINGS = ["East", "North-East", "North", "West", "South-West"] as const;

function featuresFor(p: GenPlot, i: number): string[] {
  const f: string[] = [];
  if (p.dim) f.push(`${p.dim.replace("X", " × ")} ft plot`);
  if (p.kind) f.push(`Type ${p.kind.replace("'", "")} — standard size in this layout`);
  f.push(`Faces the ${FACINGS[i % FACINGS.length]} side of the layout`);
  if (i % 7 === 0) f.push("On the 25 ft internal road");
  if (i % 11 === 0) f.push("Near the temple (mandir) at the south end");
  return f;
}

/* ------------------------------------------------------------------ venture */

export const PLOT_LAYOUT: Venture = {
  slug: "plot-layout",
  name: "Plot Layout — Revised",
  location: "Off Raebareli Road",
  city: "Lucknow",
  kind: "land",
  tagline: `${GEN.length} plot records · Interactive Plan & 3D`,
  description:
    "Explore this revised residential and commercial plotted layout through its interactive Plan, 3D experience and original source document. Plot records are reviewed by Krishna’s team before publication.",
  planW: records.widthPx,
  planH: records.heightPx,
  surveyNo: "To be confirmed with Krishna",
  approval: "Revised plot layout — 12 Feb 2025",
  totalArea: "See plot schedule",
  updatedDaysAgo: 1,
  sheetImage: "/layouts/plot-layout.png",
  tracedFrom: "pdf",
  manualOverlayOnly: true,
  plots: GEN.map((p, i) => ({
    id: p.id,
    label: p.label,
    unitKind: "plot" as const,
    // Metadata exists before geometry. Admin supplies the only drawable outline.
    poly: [],
    areaSqft: p.printedSqft ?? p.nominalSqft ?? undefined,
    dims: p.dim ?? undefined,
    facing: FACINGS[i % FACINGS.length],
    corner: i % 9 === 0,
    status: statusFor(i),
    features: featuresFor(p, i),
    priceBand: undefined,
    owner: {
      name: "Held by Krishna Estates",
      phone: "",
      transfers: 0,
      consentOnFile: false,
    },
    updatedDaysAgo: 1,
  })),
};
