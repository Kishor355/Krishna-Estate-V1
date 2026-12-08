/** Non-interactive sheet furniture: roads, greens, labels, north arrow.
 *  Authored in original sheet pixels — the SVG viewBox does the scaling. */

export type Decor =
  | { kind: "rect"; x: number; y: number; w: number; h: number; fill?: string; stroke?: string; sw?: number; dash?: string; rx?: number }
  | { kind: "text"; x: number; y: number; text: string; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: number; rotate?: number; tracking?: number }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number; stroke: string; sw?: number; dash?: string }
  | { kind: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number };

const INK = "#6d6353";
const ROAD = "#e7ddc8";
const KERB = "#cfc2a6";
const GREEN = "#dde6d3";
const GREEN_LINE = "#bccbaf";

const M = "ui-monospace, SFMono-Regular, Menlo, monospace";

export const LAND_DECOR: Decor[] = [
  { kind: "rect", x: 0, y: 0, w: 760, h: 700, fill: "#f8f2e3" },

  // green belts at the sheet margins
  { kind: "rect", x: 0, y: 0, w: 760, h: 40, fill: GREEN },
  { kind: "rect", x: 720, y: 40, w: 40, h: 628, fill: GREEN },
  { kind: "rect", x: 0, y: 668, w: 760, h: 32, fill: GREEN },
  { kind: "line", x1: 0, y1: 40, x2: 760, y2: 40, stroke: GREEN_LINE, sw: 1 },
  { kind: "line", x1: 720, y1: 40, x2: 720, y2: 668, stroke: GREEN_LINE, sw: 1 },
  { kind: "line", x1: 0, y1: 668, x2: 760, y2: 668, stroke: GREEN_LINE, sw: 1 },

  // approach road on the west
  { kind: "rect", x: 0, y: 40, w: 40, h: 628, fill: ROAD },
  { kind: "line", x1: 40, y1: 40, x2: 40, y2: 668, stroke: KERB, sw: 1.5 },
  { kind: "line", x1: 20, y1: 60, x2: 20, y2: 648, stroke: "#cdbf9f", sw: 1, dash: "7 6" },
  {
    kind: "text", x: 14, y: 354, text: "30 FT APPROACH ROAD",
    size: 10, fill: "#a1947a", anchor: "middle", rotate: -90, tracking: 3,
  },

  // two 40ft internal roads
  { kind: "rect", x: 40, y: 180, w: 680, h: 34, fill: ROAD },
  { kind: "rect", x: 40, y: 494, w: 680, h: 34, fill: ROAD },
  { kind: "line", x1: 40, y1: 180, x2: 720, y2: 180, stroke: KERB, sw: 1.2 },
  { kind: "line", x1: 40, y1: 214, x2: 720, y2: 214, stroke: KERB, sw: 1.2 },
  { kind: "line", x1: 40, y1: 494, x2: 720, y2: 494, stroke: KERB, sw: 1.2 },
  { kind: "line", x1: 40, y1: 528, x2: 720, y2: 528, stroke: KERB, sw: 1.2 },
  { kind: "line", x1: 60, y1: 197, x2: 700, y2: 197, stroke: "#cdbf9f", sw: 1, dash: "8 7" },
  { kind: "line", x1: 60, y1: 511, x2: 700, y2: 511, stroke: "#cdbf9f", sw: 1, dash: "8 7" },
  { kind: "text", x: 88, y: 202, text: "40 FT ROAD", size: 9.5, fill: "#a1947a", tracking: 2.5 },
  { kind: "text", x: 88, y: 516, text: "40 FT ROAD", size: 9.5, fill: "#a1947a", tracking: 2.5 },

  // corner park
  { kind: "rect", x: 584, y: 354, w: 136, h: 140, fill: GREEN, stroke: GREEN_LINE, sw: 1 },
  { kind: "circle", cx: 620, cy: 392, r: 14, fill: "#cdddc2" },
  { kind: "circle", cx: 668, cy: 430, r: 20, fill: "#cdddc2" },
  { kind: "circle", cx: 626, cy: 460, r: 11, fill: "#cdddc2" },
  { kind: "text", x: 652, y: 486, text: "CORNER PARK", size: 8.5, fill: "#7d9271", anchor: "middle", tracking: 2 },

  // entry gate marker
  { kind: "rect", x: 4, y: 176, w: 30, h: 4, fill: "#b4553a" },
  { kind: "rect", x: 4, y: 214, w: 30, h: 4, fill: "#b4553a" },
  { kind: "text", x: 46, y: 172, text: "ENTRY", size: 8, fill: "#b4553a", tracking: 2 },

  // trees along the belts
  { kind: "circle", cx: 120, cy: 20, r: 7, fill: "#c3d5b6" },
  { kind: "circle", cx: 190, cy: 20, r: 5, fill: "#c3d5b6" },
  { kind: "circle", cx: 400, cy: 20, r: 7, fill: "#c3d5b6" },
  { kind: "circle", cx: 560, cy: 20, r: 5, fill: "#c3d5b6" },
  { kind: "circle", cx: 740, cy: 120, r: 5, fill: "#c3d5b6" },
  { kind: "circle", cx: 740, cy: 300, r: 6, fill: "#c3d5b6" },
  { kind: "circle", cx: 740, cy: 600, r: 5, fill: "#c3d5b6" },
  { kind: "circle", cx: 300, cy: 684, r: 5, fill: "#c3d5b6" },
  { kind: "circle", cx: 420, cy: 684, r: 6, fill: "#c3d5b6" },

  // north arrow
  { kind: "circle", cx: 736, cy: 58, r: 11, fill: "none", stroke: INK, sw: 1 },
  { kind: "line", x1: 736, y1: 68, x2: 736, y2: 49, stroke: INK, sw: 1.4 },
  { kind: "line", x1: 736, y1: 49, x2: 731, y2: 57, stroke: INK, sw: 1.4 },
  { kind: "line", x1: 736, y1: 49, x2: 741, y2: 57, stroke: INK, sw: 1.4 },

  // scale bar
  { kind: "line", x1: 48, y1: 684, x2: 128, y2: 684, stroke: INK, sw: 1.4 },
  { kind: "line", x1: 48, y1: 679, x2: 48, y2: 689, stroke: INK, sw: 1.4 },
  { kind: "line", x1: 128, y1: 679, x2: 128, y2: 689, stroke: INK, sw: 1.4 },
  { kind: "text", x: 88, y: 677, text: "0 — 80 ft", size: 8, fill: INK, anchor: "middle" },

  // title block
  { kind: "text", x: 700, y: 684, text: "SAI NAGAR · PHASE II · LP-4471", size: 8, fill: "#a1947a", anchor: "end", tracking: 1.5 },
];

export const APARTMENT_DECOR: Decor[] = [
  { kind: "rect", x: 0, y: 0, w: 760, h: 470, fill: "#f8f2e3" },

  // thick outer wall
  { kind: "rect", x: 30, y: 30, w: 700, h: 380, fill: "none", stroke: "#8f8574", sw: 5 },
  { kind: "rect", x: 36, y: 36, w: 688, h: 368, fill: "none", stroke: "#cfc2a6", sw: 1 },

  // corridor between the two rows
  { kind: "rect", x: 40, y: 208, w: 680, h: 34, fill: ROAD },
  { kind: "line", x1: 40, y1: 208, x2: 720, y2: 208, stroke: KERB, sw: 1 },
  { kind: "line", x1: 40, y1: 242, x2: 720, y2: 242, stroke: KERB, sw: 1 },

  // service core
  { kind: "rect", x: 360, y: 40, w: 40, h: 168, fill: "#eee5d2", stroke: "#b9ab8e", sw: 1.2 },
  { kind: "rect", x: 362, y: 44, w: 36, h: 60, fill: "#e3d9c3", stroke: "#b9ab8e", sw: 0.8 },
  { kind: "text", x: 380, y: 78, text: "LIFT", size: 7.5, fill: INK, anchor: "middle", tracking: 1.5 },
  { kind: "rect", x: 362, y: 110, w: 36, h: 92, fill: "none", stroke: "#b9ab8e", sw: 0.8 },
  { kind: "line", x1: 362, y1: 110, x2: 398, y2: 202, stroke: "#b9ab8e", sw: 0.8 },
  { kind: "line", x1: 398, y1: 110, x2: 362, y2: 202, stroke: "#b9ab8e", sw: 0.8 },
  { kind: "text", x: 380, y: 120, text: "STAIR", size: 7, fill: INK, anchor: "middle", tracking: 1.2 },

  { kind: "rect", x: 360, y: 242, w: 40, h: 168, fill: "#eee5d2", stroke: "#b9ab8e", sw: 1.2 },
  { kind: "rect", x: 362, y: 246, w: 36, h: 92, fill: "none", stroke: "#b9ab8e", sw: 0.8 },
  { kind: "line", x1: 362, y1: 246, x2: 398, y2: 338, stroke: "#b9ab8e", sw: 0.8 },
  { kind: "line", x1: 398, y1: 246, x2: 362, y2: 338, stroke: "#b9ab8e", sw: 0.8 },
  { kind: "text", x: 380, y: 256, text: "STAIR", size: 7, fill: INK, anchor: "middle", tracking: 1.2 },
  { kind: "rect", x: 362, y: 342, w: 36, h: 64, fill: "#e3d9c3", stroke: "#b9ab8e", sw: 0.8 },
  { kind: "text", x: 380, y: 378, text: "LIFT", size: 7.5, fill: INK, anchor: "middle", tracking: 1.5 },

  // wing labels
  { kind: "text", x: 200, y: 230, text: "WING  A", size: 9, fill: "#a1947a", anchor: "middle", tracking: 4 },
  { kind: "text", x: 560, y: 230, text: "WING  B", size: 9, fill: "#a1947a", anchor: "middle", tracking: 4 },

  // entrance lobby
  { kind: "rect", x: 336, y: 410, w: 88, h: 34, fill: "#eee5d2", stroke: "#b9ab8e", sw: 1.2 },
  { kind: "text", x: 380, y: 432, text: "LOBBY", size: 7.5, fill: INK, anchor: "middle", tracking: 1.5 },
  { kind: "rect", x: 360, y: 444, w: 40, h: 6, fill: "#b4553a" },

  // north arrow
  { kind: "circle", cx: 736, cy: 52, r: 10, fill: "none", stroke: INK, sw: 1 },
  { kind: "line", x1: 736, y1: 61, x2: 736, y2: 43, stroke: INK, sw: 1.3 },
  { kind: "line", x1: 736, y1: 43, x2: 732, y2: 50, stroke: INK, sw: 1.3 },
  { kind: "line", x1: 736, y1: 43, x2: 740, y2: 50, stroke: INK, sw: 1.3 },

  // title block
  { kind: "text", x: 736, y: 462, text: "SHREEJI HEIGHTS · TYPICAL FLOOR · CC-2023", size: 7.5, fill: "#a1947a", anchor: "end", tracking: 1.2 },
];

export function decorFor(slug: string): Decor[] {
  return slug === "shreeji-heights" ? APARTMENT_DECOR : LAND_DECOR;
}
