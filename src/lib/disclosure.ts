import type { Plot, PlotStatus, Role } from "./types";

/**
 * ============================================================================
 *  DISCLOSURE LADDER — the single source of truth
 * ============================================================================
 *
 *  Every screen asks this module for permission. Nothing else decides who sees
 *  what. When this file is ported to production it becomes a Postgres RLS
 *  policy + a server-side projection function, but the *table* stays identical.
 *
 *  Governing rule: the viewer never receives a field the ladder forbids — the
 *  restriction is applied in the payload, not hidden with CSS.
 *
 *  The commercial rule it enforces: a buyer can never obtain an owner's
 *  identity or phone number. Krishna is structurally unbypassable.
 * ============================================================================
 */

export type Field =
  | "identity"
  | "status"
  | "area"
  | "dims"
  | "facing"
  | "features"
  | "price_band"
  | "exact_price"
  | "listed_on"
  | "ownership_verified"
  | "held_since"
  | "transfer_count"
  | "owner_first_initial"
  | "owner_full_name"
  | "owner_phone"
  | "registry_no"
  | "sale_history"
  | "last_updated";

/** What a role may see on a given plot status. Anything absent = denied. */
const LADDER: Record<Role, Record<PlotStatus, readonly Field[]>> = {
  guest: {
    available: ["identity", "status", "area", "dims", "facing", "features", "price_band", "last_updated"],
    sale_in_progress: ["identity", "status", "area", "dims", "facing", "last_updated"],
    sold: ["identity", "status", "area", "dims", "last_updated"],
    on_hold: ["identity", "status", "area", "last_updated"],
    under_construction: ["identity", "status", "area", "dims", "last_updated"],
  },
  paid: {
    available: [
      "identity", "status", "area", "dims", "facing", "features",
      "price_band", "exact_price", "listed_on", "last_updated",
    ],
    sale_in_progress: [
      "identity", "status", "area", "dims", "facing", "features",
      "price_band", "listed_on", "last_updated",
    ],
    sold: ["identity", "status", "area", "dims", "facing", "listed_on", "ownership_verified", "held_since", "transfer_count", "last_updated"],
    on_hold: ["identity", "status", "area", "dims", "last_updated"],
    under_construction: [
      "identity", "status", "area", "dims", "facing", "features",
      "price_band", "listed_on", "ownership_verified", "held_since", "last_updated",
    ],
  },
  subadmin: {
    available: ["identity", "status", "area", "dims", "facing", "features", "price_band", "exact_price", "listed_on", "owner_first_initial", "last_updated"],
    sale_in_progress: ["identity", "status", "area", "dims", "facing", "features", "price_band", "listed_on", "owner_first_initial", "last_updated"],
    sold: ["identity", "status", "area", "dims", "facing", "listed_on", "ownership_verified", "held_since", "transfer_count", "last_updated"],
    on_hold: ["identity", "status", "area", "dims", "listed_on", "last_updated"],
    under_construction: ["identity", "status", "area", "dims", "facing", "features", "price_band", "listed_on", "owner_first_initial", "last_updated"],
  },
  admin: {
    available: ["identity", "status", "area", "dims", "facing", "features", "price_band", "exact_price", "listed_on", "owner_full_name", "owner_phone", "sale_history", "last_updated"],
    sale_in_progress: ["identity", "status", "area", "dims", "facing", "features", "price_band", "listed_on", "owner_full_name", "owner_phone", "registry_no", "sale_history", "last_updated"],
    sold: ["identity", "status", "area", "dims", "facing", "listed_on", "owner_full_name", "owner_phone", "registry_no", "sale_history", "last_updated"],
    on_hold: ["identity", "status", "area", "dims", "listed_on", "owner_full_name", "owner_phone", "sale_history", "last_updated"],
    under_construction: ["identity", "status", "area", "dims", "facing", "features", "price_band", "listed_on", "owner_full_name", "owner_phone", "sale_history", "last_updated"],
  },
};

export function canSee(role: Role, status: PlotStatus, field: Field): boolean {
  return LADDER[role][status].includes(field);
}

/**
 * The server-side projection. In production this is what actually shapes the
 * JSON before it leaves the building, so a forbidden field is never on the
 * wire. The UI only ever renders what survives this function.
 */
export function projectPlot(plot: Plot, role: Role) {
  const s = plot.status;
  const ok = (f: Field) => canSee(role, s, f);

  const anyOwnerField =
    ok("owner_full_name") || ok("owner_phone") || ok("owner_first_initial") ||
    ok("ownership_verified") || ok("held_since") || ok("transfer_count");

  const owner = anyOwnerField
    ? {
        /** False at every buyer-facing tier: no name, no phone, ever. */
        identifiable: Boolean(ok("owner_full_name") || ok("owner_phone")),
        name: ok("owner_full_name")
          ? plot.owner.name
          : ok("owner_first_initial")
            ? plot.owner.name ? `${plot.owner.name.charAt(0)}. ••••` : undefined
            : undefined,
        phone: ok("owner_phone") ? plot.owner.phone : undefined,
        registry: ok("registry_no") ? plot.owner.registry : undefined,
        acquiredOn: ok("sale_history") ? plot.owner.acquiredOn : undefined,
        verified: ok("ownership_verified") ? true : undefined,
        heldSince: ok("held_since") ? plot.owner.acquiredOn : undefined,
        transfers: ok("transfer_count") ? (plot.owner.transfers ?? 0) : undefined,
        consentOnFile: ok("owner_full_name") ? plot.owner.consentOnFile : undefined,
      }
    : undefined;

  return {
    id: plot.id,
    label: plot.label,
    unitKind: plot.unitKind,
    floor: plot.floor,
    poly: plot.poly,
    status: plot.status,
    areaSqft: ok("area") ? plot.areaSqft : undefined,
    dims: ok("dims") ? plot.dims : undefined,
    facing: ok("facing") ? plot.facing : undefined,
    corner: ok("facing") ? plot.corner : undefined,
    features: ok("features") ? plot.features : [],
    priceBand: ok("price_band") ? plot.priceBand : undefined,
    exactPrice: ok("exact_price") ? plot.exactPrice : undefined,
    listedOn: ok("listed_on") ? plot.listedOn : undefined,
    updatedDaysAgo: plot.updatedDaysAgo,
    lockedCount: countLocked(role, s),
    owner,
  };
}

export type ProjectedPlot = ReturnType<typeof projectPlot>;

const MAX_FIELDS = 14;

function countLocked(role: Role, status: PlotStatus): number {
  const seen = LADDER[role][status].length;
  return Math.max(0, MAX_FIELDS - 8 - seen); // rough "how much is behind the paywall"
}

/** What is the viewer actually allowed to *do* with this plot? */
export function availableActions(role: Role, status: PlotStatus) {
  return {
    enquireToKrishna: role !== "admin" && status === "available",
    requestInfo: role === "paid" && status !== "available",
    viewOwnership: role === "admin",
    editAsSubadmin: role === "subadmin",
    scheduleVisit: role === "paid" && (status === "available" || status === "sale_in_progress"),
    upgradePrompt:
      role === "guest" && (status === "sold" || status === "sale_in_progress"),
  };
}
