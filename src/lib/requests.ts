import type { ChangeRequest } from "./types";

/**
 * Sub-admins never write to live data. They file a change request; an admin
 * approves it and only then is the record applied and the layout version
 * bumped. This queue is the whole reason the publish workflow exists.
 */
export const CHANGE_REQUESTS: ChangeRequest[] = [
  {
    id: "CR-2481",
    plotLabel: "16",
    ventureSlug: "sai-nagar-phase-2",
    field: "Status",
    from: "Available",
    to: "Sale in progress",
    requestedBy: "S. Kulkarni (sub-admin)",
    requestedOn: "22 Oct 2026",
    reason: "Buyer paid token ₹1,00,000 this morning. Agreement draft shared.",
    status: "pending",
  },
  {
    id: "CR-2479",
    plotLabel: "A-205",
    ventureSlug: "shreeji-heights",
    field: "Owner",
    from: "R. Mehta",
    to: "A. Joshi",
    requestedBy: "S. Kulkarni (sub-admin)",
    requestedOn: "21 Oct 2026",
    reason: "Resale registered on 18 Oct. New owner submitted consent form.",
    status: "pending",
  },
  {
    id: "CR-2477",
    plotLabel: "21",
    ventureSlug: "sai-nagar-phase-2",
    field: "Site note",
    from: "—",
    to: "Compound wall completed; gate shifted 4 ft east",
    requestedBy: "P. Rane (sub-admin)",
    requestedOn: "21 Oct 2026",
    reason: "Site visit observation. Affects the approach on the north side.",
    status: "pending",
  },
  {
    id: "CR-2470",
    plotLabel: "9",
    ventureSlug: "sai-nagar-phase-2",
    field: "Price band",
    from: "₹25–28 L",
    to: "₹26–29 L",
    requestedBy: "S. Kulkarni (sub-admin)",
    requestedOn: "19 Oct 2026",
    reason: "Owner revised expectation after the road widening notification.",
    status: "pending",
  },
];
