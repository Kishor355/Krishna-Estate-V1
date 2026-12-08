import type { Point } from "./types";

/** Admin-selected construction tools. No tool inspects or infers the source sheet. */
export type OverlayTool =
  | "polygon"
  | "rectangle"
  | "square"
  | "triangle"
  | "circle"
  | "ellipse"
  | "pentagon"
  | "hexagon"
  | "curve";

export const OVERLAY_TOOL_LABELS: Record<OverlayTool, string> = {
  polygon: "Trace polygon",
  rectangle: "Rectangle",
  square: "Square",
  triangle: "Triangle",
  circle: "Circle",
  ellipse: "Ellipse",
  pentagon: "Pentagon",
  hexagon: "Hexagon",
  curve: "Curve / arc",
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const point = (x: number, y: number): Point => [
  Number(clamp(x).toFixed(5)),
  Number(clamp(y).toFixed(5)),
];

function regularPolygon(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number,
  W: number,
  H: number,
): Point[] {
  return Array.from({ length: sides }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / sides;
    return point((cx + Math.cos(angle) * rx) / W, (cy + Math.sin(angle) * ry) / H);
  });
}

/**
 * Convert an Admin drag on the sheet into a normalized outline. W/H are the
 * source-sheet pixel dimensions, so Square and Circle remain visually square/
 * circular even though the stored coordinates are normalized independently.
 */
export function shapePolygon(
  tool: Exclude<OverlayTool, "polygon" | "curve">,
  start: Point,
  end: Point,
  W: number,
  H: number,
): Point[] {
  const sx = start[0] * W;
  const sy = start[1] * H;
  const ex = end[0] * W;
  const ey = end[1] * H;
  const dx = ex - sx;
  const dy = ey - sy;
  if (Math.abs(dx) < 1 || Math.abs(dy) < 1) return [];

  if (tool === "square") {
    const side = Math.min(Math.abs(dx), Math.abs(dy));
    const x2 = sx + Math.sign(dx) * side;
    const y2 = sy + Math.sign(dy) * side;
    return [
      point(sx / W, sy / H),
      point(x2 / W, sy / H),
      point(x2 / W, y2 / H),
      point(sx / W, y2 / H),
    ];
  }

  const left = Math.min(sx, ex);
  const right = Math.max(sx, ex);
  const top = Math.min(sy, ey);
  const bottom = Math.max(sy, ey);
  const cx = (left + right) / 2;
  const cy = (top + bottom) / 2;
  const rx = (right - left) / 2;
  const ry = (bottom - top) / 2;

  if (tool === "rectangle") {
    return [
      point(left / W, top / H),
      point(right / W, top / H),
      point(right / W, bottom / H),
      point(left / W, bottom / H),
    ];
  }
  if (tool === "triangle") {
    return [
      point(cx / W, top / H),
      point(right / W, bottom / H),
      point(left / W, bottom / H),
    ];
  }
  if (tool === "pentagon" || tool === "hexagon") {
    return regularPolygon(cx, cy, rx, ry, tool === "pentagon" ? 5 : 6, W, H);
  }

  // Circle is inscribed in the Admin's drag box; ellipse uses both radii.
  const circleRx = tool === "circle" ? Math.min(rx, ry) : rx;
  const circleRy = tool === "circle" ? Math.min(rx, ry) : ry;
  return regularPolygon(cx, cy, circleRx, circleRy, 32, W, H);
}

export type CurveControls = Record<number, Point>;

function midpoint(a: Point, b: Point): Point {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

export function curveHandle(anchors: Point[], index: number, controls: CurveControls): Point {
  const a = anchors[index];
  const b = anchors[(index + 1) % anchors.length];
  return controls[index] ?? midpoint(a, b);
}

/**
 * Sample each Admin-adjusted quadratic edge into the shared Point[] outline.
 * Straight edges remain straight; only edges whose handle Admin moves bend.
 * The source sheet is never analyzed. Sampling is deterministic and is used by
 * both SVG and Three.js, preventing Plan/3D curve disagreement.
 */
export function curveOutline(
  anchors: Point[],
  controls: CurveControls,
  samplesPerEdge = 8,
): Point[] {
  if (anchors.length < 3) return anchors;
  const out: Point[] = [anchors[0]];
  for (let i = 0; i < anchors.length; i += 1) {
    const a = anchors[i];
    const b = anchors[(i + 1) % anchors.length];
    const control = controls[i];
    const last = i === anchors.length - 1;
    if (control) {
      for (let j = 1; j <= samplesPerEdge; j += 1) {
        if (last && j === samplesPerEdge) continue;
        const t = j / samplesPerEdge;
        const mt = 1 - t;
        out.push(point(
          mt * mt * a[0] + 2 * mt * t * control[0] + t * t * b[0],
          mt * mt * a[1] + 2 * mt * t * control[1] + t * t * b[1],
        ));
      }
    } else if (!last) {
      out.push(b);
    }
  }
  return out;
}
