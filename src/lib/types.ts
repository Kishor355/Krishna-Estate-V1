export type PlotStatus =
  | "available"
  | "sale_in_progress"
  | "sold"
  | "on_hold"
  | "under_construction";

export type Role = "guest" | "paid" | "subadmin" | "admin";

export type VentureKind = "land" | "apartment" | "mixed";

/** Normalised point (0..1) inside the layout canvas. */
export type Point = [number, number];

export interface OwnerRecord {
  name: string;
  phone: string;
  acquiredOn?: string;
  registry?: string;
  note?: string;
  transfers?: number;
  consentOnFile: boolean;
}

export interface Plot {
  id: string;
  /** Human label printed on the plan, e.g. "12" or "A-304". */
  label: string;
  unitKind: "plot" | "flat" | "amenity";
  floor?: number;
  /**
   * Optional drawable geometry in normalised 0..1 coordinates.
   * An empty array means that this plot record has not been traced yet.
   */
  poly: Point[];
  areaSqft?: number;
  dims?: string;
  facing?: string;
  corner?: boolean;
  status: PlotStatus;
  features: string[];
  priceBand?: string;
  exactPrice?: string;
  owner: OwnerRecord;
  updatedDaysAgo: number;
  listedOn?: string;
  approvedBy?: string;
}

export interface LayoutPresentation {
  name: string;
  location: string;
  city: string;
  tagline: string;
  description: string;
  surveyNo: string;
  approval: string;
  totalArea: string;
}

export interface Venture {
  slug: string;
  name: string;
  location: string;
  city: string;
  kind: VentureKind;
  tagline: string;
  description: string;
  planW: number;
  planH: number;
  surveyNo: string;
  approval: string;
  totalArea: string;
  plots: Plot[];
  updatedDaysAgo: number;
  floors?: number;
  /** When set, the map renders this image as the base sheet (a real scanned
   *  layout) instead of the synthetic decor drawing. */
  sheetImage?: string;
  /** Immutable original source for Actual; Plan may use a processed display copy. */
  sourceImage?: string;
  /** Original source-document type; this does not imply extracted geometry. */
  tracedFrom?: "photo" | "pdf" | "cad" | "manual";
  /** Real source sheets require Admin-saved overlays; no generated fallback. */
  manualOverlayOnly?: boolean;
  /** Admin Home preference; public catalogue queries still require publication. */
  homepageVisible?: boolean;
  homepagePosition?: number;
}

export interface ChangeRequest {
  id: string;
  plotLabel: string;
  ventureSlug: string;
  field: string;
  from: string;
  to: string;
  requestedBy: string;
  requestedOn: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
}
