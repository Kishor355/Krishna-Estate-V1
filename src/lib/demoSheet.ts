import type { Plot, PlotStatus, Venture } from "./types";

/**
 * ============================================================================
 *  VENTURE 3 — "DEMO SHEET" (the real photographed layout from Krishna)
 * ============================================================================
 *
 *  Source: a phone photo of a printed layout sheet. Served from the protected
 *  `protected-sources/layouts/demo-sheet.png` file through the /layouts route.
 *  is that photo after `scripts/prepare-sheet.py` removed the shadow and the
 *  table edge. The source image is kept separate from plot geometry.
 *
 *  There are deliberately no polygons in this file. A real source-sheet layout
 *  starts blank; only an Admin-saved normalized overlay can draw a plot. The
 *  printed number, area, perimeter and frontage values below are transcription
 *  records for Admin review, not automatically inferred geometry.
 *
 *  Status assignment below is INVENTED for the prototype. Krishna must supply
 *  the real status of each of the 13 plots.
 */

export const DEMO_SHEET_W = 1139;
export const DEMO_SHEET_H = 1539;

/** Raw sheet readings: number -> [area m², perimeter m, frontage m] */
export const SHEET_READINGS: Record<string, [number, number, string]> = {
  "1": [687.19, 106.64, "11.85"],
  "2": [347.22, 81.5, "10.54"],
  "3": [380.0, 93.72, "10.54"],
  "4": [378.7, 93.26, "10.54"],
  "5": [334.04, 85.23, "10.54"],
  "6": [289.22, 76.72, "10.54"],
  "7": [255.44, 68.96, "12.40"],
  "8": [230.64, 74.07, "24.78"],
  "9": [255.11, 76.52, "29.15"],
  "10": [281.65, 68.76, "18.16"],
  "11": [228.29, 64.84, "10.50"],
  "12": [240.37, 66.79, "10.50"],
  "13": [269.07, 69.43, "10.50"],
};

/** Prototype-only status spread. Replace with Krishna's real data. */
const SHEET_STATUS: Record<string, PlotStatus> = {
  "1": "sold",
  "2": "sold",
  "3": "sale_in_progress",
  "4": "available",
  "5": "available",
  "6": "sold",
  "7": "sold",
  "8": "on_hold",
  "9": "available",
  "10": "sale_in_progress",
  "11": "available",
  "12": "available",
  "13": "sold",
};

const SHEET_NOTES: Record<string, string[]> = {
  "1": ["Largest plot on the sheet — 687.19 m²", "North corner cut where the boundary follows the site line", "Adjoins the 5.22 m internal way"],
  "2": ["Regular four-sided parcel", "10.54 m frontage on the main internal road", "Shares a boundary with plot 1"],
  "3": ["Deep parcel, 380.00 m²", "Eastern edge opens onto the internal road", "Same 10.54 m frontage as plot 2"],
  "4": ["378.70 m² — largest of the north-west terrace", "Rectangular, no cut corners", "10.54 m road frontage"],
  "5": ["334.04 m², slightly narrower than plot 4", "Same depth, same 10.54 m frontage", "Level parcel, no filling expected"],
  "6": ["289.22 m² compact parcel", "Sits mid-terrace on the north-west run", "10.54 m frontage"],
  "7": ["Corner plot — 10.54 m frontage meets a 12.40 m boundary", "255.44 m²", "Two-sided road access at the layout edge"],
  "8": ["Irregular rear boundary — 5 points on the survey", "230.64 m², the smallest parcel on the sheet", "Worth a site inspection before committing"],
  "9": ["Triangular parcel with a 29.15 m boundary", "255.11 m² but an unusual shape to build on", "The long edge faces the open ground to the south"],
  "10": ["281.65 m², deep rectangular plot", "At the southern tip of the layout", "18.16 m boundary on the long side"],
  "11": ["228.29 m², smallest unit in the southern cluster", "Seven-point boundary — irregular", "10.50 m frontage"],
  "12": ["240.37 m² regular parcel", "Fronts the 22.68 m internal way", "10.50 m wide, 66.79 m perimeter"],
  "13": ["269.07 m² corner plot", "Irregular four-sided shape on the eastern approach", "10.50 m frontage on two sides"],
};

const SHEET_OWNERS = [
  "R. Deshmukh", "S. Kulkarni", "A. Pawar", "M. Jadhav", "V. Shinde",
  "P. Gaikwad", "N. Patil", "D. Bhosale", "K. Chavan", "T. More",
  "S. Iyer", "R. Mehta", "A. Joshi",
];

const sheetPlots: Plot[] = Object.keys(SHEET_READINGS).map((label, i) => {
  const status = SHEET_STATUS[label];
  const [area, per, front] = SHEET_READINGS[label];
  const closed = status === "sold" || status === "sale_in_progress";
  return {
    id: `demo-${label}`,
    label,
    unitKind: "plot",
    // A plot record can exist before Admin traces its boundary.
    poly: [],
    areaSqft: Math.round(area * 10.7639),
    dims: `Frontage ${front} m · Perimeter ${per} m`,
    facing: i % 2 === 0 ? "North-East" : "South-West",
    corner: ["1", "7", "13"].includes(label),
    status,
    features: SHEET_NOTES[label],
    priceBand: status === "available" ? `₹${(area * 0.0135).toFixed(1)}–${(area * 0.0155).toFixed(1)} L` : undefined,
    exactPrice: closed ? `₹${(area * 0.0142).toFixed(2)} L` : undefined,
    owner: {
      name: SHEET_OWNERS[i % SHEET_OWNERS.length],
      phone: `+91 98••• ••${(110 + i * 7).toString().slice(-3)}`,
      acquiredOn: status === "sold" ? "2021" : undefined,
      registry: status === "sold" ? `DOC/WGH/${3100 + i * 11}` : undefined,
      transfers: i % 4 === 0 ? 1 : 0,
      consentOnFile: true,
    },
    updatedDaysAgo: [2, 5, 1, 9, 14, 3, 26, 40, 6, 4, 11, 2, 18][i] ?? 7,
    listedOn: "18 Mar 2025",
    approvedBy: "Krishna (Admin)",
  };
});

export const DEMO_SHEET_VENTURE: Venture = {
  slug: "demo-sheet",
  name: "Demo Sheet — Wagholi",
  location: "Wagholi, off Nagar Road",
  city: "Pune",
  kind: "land",
  tagline: "13 plot records · 4,176.94 m² · Interactive Plan & 3D",
  description:
    "Explore the supplied Wagholi layout through its interactive Plan, 3D experience and unmodified original source. Plot records and availability are reviewed by Krishna’s team before publication.",
  planW: DEMO_SHEET_W,
  planH: DEMO_SHEET_H,
  surveyNo: "Gat No. 214/2B (to confirm)",
  approval: "Layout sanctioned — number to be captured",
  totalArea: "4,176.94 m² · 1.03 acres",
  plots: sheetPlots,
  updatedDaysAgo: 2,
  sheetImage: "/layouts/demo-sheet.png",
  tracedFrom: "photo",
  manualOverlayOnly: true,
};

export function getDemoSheet(): Venture {
  return DEMO_SHEET_VENTURE;
}
