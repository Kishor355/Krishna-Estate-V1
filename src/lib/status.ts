import type { PlotStatus } from "./types";

/**
 * Status palette.
 *
 * Design constraints, in priority order:
 *  1. A plot's status must be readable at a glance, from a phone, in sunlight.
 *     That means saturated hues AND a fill opaque enough to register — the
 *     earlier 22–26% fills dissolved into the paper.
 *  2. Red = sold is intuitive, but a layout that is mostly sold must not look
 *     like an error state. Hence a brick red, not a fire-engine red.
 *  3. Status is never conveyed by colour alone. Sold and On hold also carry a
 *     hatch pattern, and every surface is text-labelled in the legend and the
 *     stats strip. Required by NFR-A11Y-02 (WCAG 2.2 AA).
 */
export const STATUS_META: Record<
  PlotStatus,
  {
    label: string;
    short: string;
    /** Stroke / text / legend swatch colour. */
    color: string;
    /** Polygon fill. */
    fill: string;
    /** Secondary wash used behind status chips in the UI. */
    soft: string;
    hint: string;
  }
> = {
  available: {
    label: "Available",
    short: "Available",
    color: "#17a34a",
    fill: "rgba(23, 163, 74, 0.45)",
    soft: "rgba(23, 163, 74, 0.12)",
    hint: "Open for purchase. Enquiry goes to Krishna.",
  },
  sale_in_progress: {
    label: "Sale in progress",
    short: "In progress",
    color: "#e8820c",
    fill: "rgba(232, 130, 12, 0.45)",
    soft: "rgba(232, 130, 12, 0.12)",
    hint: "Token / negotiation under way with one or more buyers.",
  },
  sold: {
    label: "Sold",
    short: "Sold",
    color: "#cf3d2e",
    fill: "rgba(207, 61, 46, 0.40)",
    soft: "rgba(207, 61, 46, 0.12)",
    hint: "Registered and closed. Details are private.",
  },
  on_hold: {
    label: "On hold",
    short: "On hold",
    color: "#7c3aed",
    fill: "rgba(124, 58, 237, 0.40)",
    soft: "rgba(124, 58, 237, 0.12)",
    hint: "Temporarily withdrawn by the owner.",
  },
  under_construction: {
    label: "Under construction",
    short: "Building",
    color: "#2563eb",
    fill: "rgba(37, 99, 235, 0.40)",
    soft: "rgba(37, 99, 235, 0.12)",
    hint: "Booked and construction has started on site.",
  },
};

export const STATUS_ORDER: PlotStatus[] = [
  "available",
  "sale_in_progress",
  "sold",
  "on_hold",
  "under_construction",
];

export function countByStatus(plots: { status: PlotStatus }[]) {
  const out = new Map<PlotStatus, number>();
  for (const p of plots) out.set(p.status, (out.get(p.status) ?? 0) + 1);
  return out;
}
