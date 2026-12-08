import type { Point, Plot, PlotStatus, Venture } from "./types";
import { DEMO_SHEET_VENTURE } from "./demoSheet";
import { PLOT_LAYOUT } from "./plotLayout";

/**
 * All geometry below is authored in *pixel* space of the original plan sheet,
 * then normalised to 0..1. That is the whole trick: the public map is just an
 * SVG overlay scaled to the sheet. Swapping in a real uploaded PDF/image later
 * changes nothing except the numbers in this file.
 *
 * NOTE ON OWNER DATA -------------------------------------------------------
 * In the prototype we hold owner records in the same module for convenience.
 * In production this table is Row-Level-Security protected and is NEVER part of
 * the payload sent to a browser. Only admin-gated server routes can read it.
 * See lib/disclosure.ts for the single choke point.
 */

const norm =
  (W: number, H: number) =>
  (x: number, y: number): Point =>
    [+(x / W).toFixed(5), +(y / H).toFixed(5)];

type Rect = [number, number, number, number];

function rectPoly(r: Rect, n: (x: number, y: number) => Point): Point[] {
  const [x1, y1, x2, y2] = r;
  return [n(x1, y1), n(x2, y1), n(x2, y2), n(x1, y2)];
}

/* ------------------------------------------------------------------ */
/*  VENTURE 1 — LAND LAYOUT (Sai Nagar Phase II)                       */
/* ------------------------------------------------------------------ */

const LW = 760;
const LH = 700;
const ln = norm(LW, LH);

/** Row depths in px: four rows of plots, two internal 40ft roads. */
const ROWS = [
  { y1: 40, y2: 180, facing: "South" }, // row A — faces road 1
  { y1: 214, y2: 354, facing: "North" }, // row B — faces road 1
  { y1: 354, y2: 494, facing: "South" }, // row C — back-to-back w/ B, faces road 2
  { y1: 528, y2: 668, facing: "North" }, // row D — faces road 2
];

const BANDS_6: [number, number][] = [
  [40, 153.33],
  [153.33, 266.67],
  [266.67, 380],
  [380, 493.33],
  [493.33, 606.67],
  [606.67, 720],
];

/** Row C is narrower — five plots plus a corner park in the sixth band. */
const BANDS_5: [number, number][] = [
  [40, 176],
  [176, 312],
  [312, 448],
  [448, 584],
  [584, 720],
];

const FT_PER_PX = 0.3;

type LandSpec = {
  label: string;
  band: number;
  row: number;
  status: PlotStatus;
  corner?: boolean;
  features?: string[];
  owner?: string;
  updatedDaysAgo: number;
  priceBand?: string;
};

const OWNER_NAMES = [
  "R. Deshmukh",
  "S. Kulkarni",
  "A. Pawar",
  "M. Jadhav",
  "V. Shinde",
  "P. Gaikwad",
  "N. Patil",
  "D. Bhosale",
  "K. Chavan",
  "T. More",
];

/** Hand-authored so the demo stays legible and the numbers add up. */
const LAND_SPECS: LandSpec[] = [
  // Row A — 6 plots, south facing the first 40ft road
  { label: "1", band: 0, row: 0, status: "available", corner: true, updatedDaysAgo: 3, priceBand: "₹28–31 L", features: ["Corner plot — two-side road access", "East-facing main door possible", "No overhead high-tension line"] },
  { label: "2", band: 1, row: 0, status: "available", updatedDaysAgo: 3, priceBand: "₹26–29 L", features: ["Open ground in front of the main door", "Rectangular — no cut corners", "6 m from the internal road"] },
  { label: "3", band: 2, row: 0, status: "sold", updatedDaysAgo: 120, owner: "R. Deshmukh" },
  { label: "4", band: 3, row: 0, status: "sold", updatedDaysAgo: 96, owner: "S. Kulkarni" },
  { label: "5", band: 4, row: 0, status: "sale_in_progress", updatedDaysAgo: 5, priceBand: "₹29–32 L", features: ["Two buyers negotiating — token expected", "North-east entry possible"] },
  { label: "6", band: 5, row: 0, status: "on_hold", corner: true, updatedDaysAgo: 22, features: ["Withdrawn by owner pending partition deed", "Corner plot, widest frontage in row A"] },

  // Row B — 6 plots, north facing
  { label: "7", band: 0, row: 1, status: "sold", updatedDaysAgo: 210, owner: "A. Pawar" },
  { label: "8", band: 1, row: 1, status: "available", updatedDaysAgo: 8, priceBand: "₹25–28 L", features: ["Park-facing across the road", "Vaastu-compliant north entry", "Level plot, no filling required"] },
  { label: "9", band: 2, row: 1, status: "available", updatedDaysAgo: 8, priceBand: "₹25–28 L", features: ["Walkable to the society water tank", "34 ft frontage"] },
  { label: "10", band: 3, row: 1, status: "sold", updatedDaysAgo: 154, owner: "M. Jadhav" },
  { label: "11", band: 4, row: 1, status: "available", updatedDaysAgo: 11, priceBand: "₹27–30 L", features: ["Open ground in front of the main door", "Second row from the entry gate"] },
  { label: "12", band: 5, row: 1, status: "sold", corner: true, updatedDaysAgo: 187, owner: "V. Shinde" },

  // Row C — 5 plots, south facing the second road
  { label: "13", band: 0, row: 2, status: "sold", corner: true, updatedDaysAgo: 240, owner: "P. Gaikwad" },
  { label: "14", band: 1, row: 2, status: "sale_in_progress", updatedDaysAgo: 2, priceBand: "₹33–36 L", features: ["Widest plot in row C — 41 ft frontage", "Approved plan for a duplex available"] },
  { label: "15", band: 2, row: 2, status: "available", updatedDaysAgo: 6, priceBand: "₹32–35 L", features: ["Park-facing on the east corner", "Morning sun on the front verandah"] },
  { label: "16", band: 3, row: 2, status: "available", updatedDaysAgo: 6, priceBand: "₹30–33 L", features: ["Quiet — no through traffic on this stretch"] },
  { label: "17", band: 4, row: 2, status: "sold", updatedDaysAgo: 300, owner: "N. Patil" },

  // Row D — 6 plots, north facing the second road
  { label: "18", band: 0, row: 3, status: "available", updatedDaysAgo: 4, priceBand: "₹26–29 L", features: ["Open ground in front of the main door", "Nearest to the proposed community hall"] },
  { label: "19", band: 1, row: 3, status: "sold", updatedDaysAgo: 175, owner: "D. Bhosale" },
  { label: "20", band: 2, row: 3, status: "sold", updatedDaysAgo: 201, owner: "K. Chavan" },
  { label: "21", band: 3, row: 3, status: "under_construction", updatedDaysAgo: 9, priceBand: "₹31–34 L", features: ["Foundation laid, G+1 sanctioned", "Owner building for family — may consider resale"] },
  { label: "22", band: 4, row: 3, status: "sale_in_progress", updatedDaysAgo: 3, priceBand: "₹29–32 L", features: ["Loan pre-sanction in progress", "Corner plot, two-side access"] },
  { label: "23", band: 5, row: 3, status: "sold", corner: true, updatedDaysAgo: 260, owner: "T. More" },
];

const FEATURE_FALLBACK = [
  "Regular shape — no encroachment history",
  "Clear title, mother deed available for inspection",
  "Adjacent to a 30 ft internal road",
];

const landPlots: Plot[] = LAND_SPECS.map((s, i) => {
  const row = ROWS[s.row];
  const bands = s.row === 2 ? BANDS_5 : BANDS_6;
  const [x1, x2] = bands[s.band];
  const wFt = Math.round((x2 - x1) * FT_PER_PX);
  const hFt = Math.round((row.y2 - row.y1) * FT_PER_PX);

  return {
    id: `pn2-${s.label}`,
    label: s.label,
    unitKind: "plot",
    poly: rectPoly([x1, row.y1, x2, row.y2], ln),
    areaSqft: Math.round((wFt * hFt) / 5) * 5,
    dims: `${wFt} × ${hFt} ft`,
    facing: row.facing,
    corner: s.corner,
    status: s.status,
    features: s.features ?? FEATURE_FALLBACK.slice(0, 2),
    priceBand: s.priceBand,
    exactPrice:
      s.status === "sold" || s.status === "sale_in_progress"
        ? s.priceBand?.replace(/–\d+/, "")
        : undefined,
    owner: {
      name: s.owner ?? OWNER_NAMES[i % OWNER_NAMES.length],
      phone: `+91 98••• ••${(100 + i).toString().slice(-3)}`,
      acquiredOn: s.status === "sold" ? "2019 – 2023" : undefined,
      registry: s.status === "sold" ? `DOC/PN2/${2400 + i * 7}` : undefined,
      transfers: i % 3 === 0 ? 1 : 0,
      consentOnFile: true,
    },
    updatedDaysAgo: s.updatedDaysAgo,
    listedOn: "12 Jun 2024",
    approvedBy: "Krishna (Admin)",
  };
});

/* ------------------------------------------------------------------ */
/*  VENTURE 2 — APARTMENT FLOOR PLATE (Shreeji Heights)                */
/* ------------------------------------------------------------------ */

const AW = 760;
const AH = 470;
const an = norm(AW, AH);

const A_WINGS = [
  { name: "A", x1: 40, x2: 360 },
  { name: "B", x1: 400, x2: 720 },
];
const A_ROWS = [
  { y1: 40, y2: 208 }, // north row, opens onto the corridor
  { y1: 242, y2: 410 }, // south row, opens onto the corridor
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const FLAT_OWNERS = [
  "S. Iyer", "R. Mehta", "A. Joshi", "H. Shaikh", "B. Naik",
  "P. Rane", "G. Kadam", "S. Fernandes", "Y. Kale", "U. Sane",
  "C. Dias", "L. Wagh",
];

const FLAT_FEATURES = [
  "East-facing balcony — morning light",
  "Overlooks the central landscape",
  "Corner unit with cross ventilation",
  "Vaastu-compliant entry",
  "No common wall with wet areas",
  "Adjacent to the lift lobby",
  "Park-facing, no building in front",
];

const FLAT_TYPES = [
  { type: "2 BHK", carpet: 712, dims: "Carpet 712 sqft · Built-up 928 sqft" },
  { type: "1 BHK", carpet: 468, dims: "Carpet 468 sqft · Built-up 612 sqft" },
  { type: "3 BHK", carpet: 1044, dims: "Carpet 1,044 sqft · Built-up 1,360 sqft" },
  { type: "2 BHK", carpet: 786, dims: "Carpet 786 sqft · Built-up 1,024 sqft" },
];

function flatStatus(floor: number, wing: string, idx: number): PlotStatus {
  const h = hash(`${floor}-${wing}-${idx}`) % 100;
  // Ground + 1st floors are the ones already sold; upper floors still moving.
  const bias = floor <= 2 ? 18 : 6;
  if (h < 12) return "on_hold";
  if (h < 26 + bias) return "available";
  if (h < 46 + bias) return "sale_in_progress";
  if (h < 66) return "under_construction";
  return "sold";
}

function buildFlats(floor: number): Plot[] {
  const out: Plot[] = [];
  A_WINGS.forEach((wing) => {
    const colW = (wing.x2 - wing.x1) / 3;
    let idx = 0;
    A_ROWS.forEach((row) => {
      for (let c = 0; c < 3; c++) {
        idx += 1;
        const key = `${floor}-${wing.name}-${idx}`;
        const unitNo = `${wing.name}-${floor}0${idx}`;
        const t = FLAT_TYPES[hash(unitNo) % FLAT_TYPES.length];
        const status = flatStatus(floor, wing.name, idx);
        const fh = hash(key);
        out.push({
          id: `sh-${unitNo}`,
          label: unitNo,
          unitKind: "flat",
          floor,
          poly: rectPoly(
            [
              wing.x1 + colW * c,
              row.y1,
              wing.x1 + colW * (c + 1),
              row.y2,
            ],
            an,
          ),
          areaSqft: t.carpet,
          dims: t.dims,
          facing: c === 0 ? "West" : c === 2 ? "East" : "North",
          corner: c === 0 && row.y1 === A_ROWS[0].y1,
          status,
          features: [
            FLAT_FEATURES[fh % FLAT_FEATURES.length],
            FLAT_FEATURES[(fh + 3) % FLAT_FEATURES.length],
          ],
          priceBand:
            status === "available" || status === "sale_in_progress"
              ? `₹${(t.carpet * 0.0062).toFixed(1)}–${(t.carpet * 0.0071).toFixed(1)} Cr`
              : undefined,
          owner: {
            name: FLAT_OWNERS[fh % FLAT_OWNERS.length],
            phone: `+91 90••• ••${(fh % 900) + 100}`,
            acquiredOn: status === "sold" ? "2022" : undefined,
            registry: status === "sold" ? `DOC/SH/${1200 + (fh % 800)}` : undefined,
            transfers: fh % 4 === 0 ? 1 : 0,
            consentOnFile: true,
          },
          updatedDaysAgo: (fh % 30) + 1,
          listedOn: "04 Feb 2025",
          approvedBy: "Krishna (Admin)",
        });
      }
    });
  });
  return out;
}

/* ------------------------------------------------------------------ */
/*  VENTURES                                                           */
/* ------------------------------------------------------------------ */

export const VENTURES: Venture[] = [
  {
    slug: "sai-nagar-phase-2",
    name: "Sai Nagar — Phase II",
    location: "Wagholi, off Nagar Road",
    city: "Pune",
    kind: "land",
    tagline: "23 NA plots on a 40ft internal road grid",
    description:
      "A phase-II plotted layout with 23 non-agricultural plots across four rows, two 40ft internal roads and a corner park. Title clear, collected 7/12 extract available for inspection.",
    planW: LW,
    planH: LH,
    surveyNo: "Gat No. 214/2B, Wagholi",
    approval: "PMRDA sanctioned layout (LP No. 4471)",
    totalArea: "1.6 acres",
    plots: landPlots,
    updatedDaysAgo: 3,
  },
  {
    slug: "shreeji-heights",
    name: "Shreeji Heights",
    location: "Kharadi Annexe",
    city: "Pune",
    kind: "apartment",
    tagline: "G + 4, 12 units per floor, two wings",
    description:
      "A G+4 residential building with two wings and 48 units. The plan below shows a single floor plate; use the floor selector to move between levels.",
    planW: AW,
    planH: AH,
    surveyNo: "Final Plot 88, Kharadi",
    approval: "PMRDA Commencement Certificate (CC) issued",
    totalArea: "0.4 acres",
    plots: buildFlats(1).concat(buildFlats(2), buildFlats(3), buildFlats(4)),
    updatedDaysAgo: 1,
    floors: 4,
  },
];

/** The real, photographed sheet from Krishna — listed first on purpose. */
export const ALL_VENTURES: Venture[] = [
  // first: the one traced from a real vector PDF, so the newest work leads
  PLOT_LAYOUT,
  DEMO_SHEET_VENTURE,
  ...VENTURES,
];

export function getVenture(slug: string): Venture | undefined {
  return ALL_VENTURES.find((v) => v.slug === slug);
}

export function getFloorPlots(v: Venture, floor?: number): Plot[] {
  if (!v.floors) return v.plots;
  return v.plots.filter((p) => p.floor === (floor ?? 1));
}
