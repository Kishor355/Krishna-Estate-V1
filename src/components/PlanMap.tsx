"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { decorFor, type Decor } from "@/lib/decor";
import { STATUS_META } from "@/lib/status";
import { hasPlotOutline, requiresManualOverlay, validPolygon } from "@/lib/geometryPolicy";
import type { ProjectedPlot } from "@/lib/disclosure";
import type { PlotStatus, Point, Venture } from "@/lib/types";
import type { OverlayTool } from "@/lib/overlayTools";

type View = { k: number; tx: number; ty: number };

export type PlanEditing = {
  selectedId: string;
  draft: Point[];
  drawing: boolean;
  hasChanges: boolean;
  tool: OverlayTool;
  curveAnchors: Point[];
  curveHandles: Point[];
  onAddPoint: (point: Point) => void;
  onMovePoint: (index: number, point: Point) => void;
  onMoveCurveAnchor: (index: number, point: Point) => void;
  onMoveCurveControl: (index: number, point: Point) => void;
  onBeginShape: (point: Point) => void;
  onUpdateShape: (point: Point) => void;
  onFinishShape: (point?: Point) => void;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function bboxOf(poly: [number, number][]) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of poly) {
    x1 = Math.min(x1, x); y1 = Math.min(y1, y);
    x2 = Math.max(x2, x); y2 = Math.max(y2, y);
  }
  return { x1, y1, x2, y2, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 };
}

function DecorLayer({ items }: { items: Decor[] }) {
  const mono = "ui-monospace, SFMono-Regular, Menlo, monospace";
  return (
    <g aria-hidden="true" style={{ pointerEvents: "none" }}>
      {items.map((d, i) => {
        if (d.kind === "rect") {
          return (
            <rect
              key={i} x={d.x} y={d.y} width={d.w} height={d.h}
              fill={d.fill ?? "none"} stroke={d.stroke ?? "none"}
              strokeWidth={d.sw ?? 1} strokeDasharray={d.dash} rx={d.rx}
            />
          );
        }
        if (d.kind === "text") {
          return (
            <text
              key={i} x={d.x} y={d.y} fill={d.fill ?? "#6d6353"} fontSize={d.size ?? 10}
              textAnchor={d.anchor ?? "start"} fontWeight={d.weight ?? 500}
              fontFamily={mono} letterSpacing={d.tracking ?? 0}
              transform={d.rotate ? `rotate(${d.rotate} ${d.x} ${d.y})` : undefined}
            >
              {d.text}
            </text>
          );
        }
        if (d.kind === "line") {
          return (
            <line
              key={i} x1={d.x1} y1={d.y1} x2={d.x2} y2={d.y2}
              stroke={d.stroke} strokeWidth={d.sw ?? 1} strokeDasharray={d.dash}
              strokeLinecap="round"
            />
          );
        }
        return (
          <circle
            key={i} cx={d.cx} cy={d.cy} r={d.r}
            fill={d.fill ?? "none"} stroke={d.stroke ?? "none"} strokeWidth={d.sw ?? 1}
          />
        );
      })}
    </g>
  );
}

export function PlanMap({
  venture,
  plots,
  selectedId,
  onSelect,
  mode = "plan",
  compact = false,
  emphasis = null,
  editing = null,
}: {
  venture: Venture;
  plots: ProjectedPlot[];
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  mode?: "plan" | "volume";
  compact?: boolean;
  /** Legend filter: dim every plot whose status does not match. */
  emphasis?: PlotStatus | null;
  /** Optional Admin quick-tracing session. It shares the normal Plan canvas. */
  editing?: PlanEditing | null;
}) {
  const W = venture.planW;
  const H = venture.planH;
  const decor = useMemo(
    () => (venture.sheetImage ? [] : decorFor(venture.slug)),
    [venture.slug, venture.sheetImage],
  );

  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);

  const [view, setView] = useState<View>({ k: 1, tx: 0, ty: 0 });
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [editDragIndex, setEditDragIndex] = useState<number | null>(null);
  const [curveDrag, setCurveDrag] = useState<{ kind: "anchor" | "control"; index: number } | null>(null);
  const [shapeDragging, setShapeDragging] = useState(false);
  const tipRef = useRef<HTMLDivElement>(null);

  // Tooltip follows the cursor imperatively — re-rendering 40+ polygons on
  // every mousemove would be visible jank on a mid-range Android phone.
  const moveTip = useCallback((e: React.MouseEvent) => {
    const el = tipRef.current;
    if (el) el.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 16}px)`;
  }, []);

  const clampView = useCallback(
    (v: View): View => {
      const k = clamp(v.k, 1, 7);
      return {
        k,
        tx: clamp(v.tx, W * (1 - k), 0),
        ty: clamp(v.ty, H * (1 - k), 0),
      };
    },
    [W, H],
  );

  /* ---- wheel zoom (non-passive so we can stop the page scrolling) ---- */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const vx = ((e.clientX - rect.left) / rect.width) * W;
      const vy = ((e.clientY - rect.top) / rect.height) * H;
      const factor = Math.exp(-e.deltaY * 0.0016);
      setView((prev) => {
        const k = clamp(prev.k * factor, 1, 7);
        const ratio = k / prev.k;
        return clampView({
          k,
          tx: vx - (vx - prev.tx) * ratio,
          ty: vy - (vy - prev.ty) * ratio,
        });
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [W, H, clampView]);

  const zoomBy = useCallback(
    (factor: number) => {
      setView((prev) => {
        const k = clamp(prev.k * factor, 1, 7);
        const ratio = k / prev.k;
        const vx = W / 2;
        const vy = H / 2;
        return clampView({ k, tx: vx - (vx - prev.tx) * ratio, ty: vy - (vy - prev.ty) * ratio });
      });
    },
    [W, H, clampView],
  );

  const reset = useCallback(() => setView({ k: 1, tx: 0, ty: 0 }), []);

  const eventPoint = useCallback((event: { clientX: number; clientY: number }): Point | null => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return null;
    // Invert the same translate/scale used by the SVG group. This keeps quick
    // tracing aligned after the operator zooms or pans the Plan.
    const x = ((event.clientX - rect.left) / rect.width) * W;
    const y = ((event.clientY - rect.top) / rect.height) * H;
    return [
      Number(clamp((x - view.tx) / view.k / W, 0, 1).toFixed(5)),
      Number(clamp((y - view.ty) / view.k / H, 0, 1).toFixed(5)),
    ];
  }, [H, W, view]);

  const onPointerDown = (e: React.PointerEvent) => {
    suppressClickRef.current = false;
    if ((e.target as Element).closest("button")) return;
    if (editing?.drawing && editing.tool !== "polygon" && editing.tool !== "curve") {
      const point = eventPoint(e);
      if (point) {
        e.preventDefault();
        editing.onBeginShape(point);
        setShapeDragging(true);
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      }
      return;
    }
    if (editing?.drawing || editDragIndex !== null || curveDrag !== null || view.k <= 1.01) return;
    dragRef.current = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, moved: false };
    (e.target as Element).setPointerCapture?.(e.pointerId);
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (shapeDragging && editing?.drawing) {
      e.preventDefault();
      const point = eventPoint(e);
      if (point) editing.onUpdateShape(point);
      return;
    }
    if (curveDrag && editing && !editing.drawing) {
      e.preventDefault();
      const point = eventPoint(e);
      if (point) {
        if (curveDrag.kind === "anchor") editing.onMoveCurveAnchor(curveDrag.index, point);
        else editing.onMoveCurveControl(curveDrag.index, point);
      }
      return;
    }
    if (editDragIndex !== null && editing && !editing.drawing) {
      e.preventDefault();
      const point = eventPoint(e);
      if (point) editing.onMovePoint(editDragIndex, point);
      return;
    }
    const d = dragRef.current;
    if (!d) return;
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = ((e.clientX - d.x) / rect.width) * W;
    const dy = ((e.clientY - d.y) / rect.height) * H;
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) d.moved = true;
    const k = view.k;
    setView((prev) =>
      clampView({ k: prev.k, tx: clamp(d.tx + dx, W * (1 - k), 0), ty: clamp(d.ty + dy, H * (1 - k), 0) }),
    );
  };

  const endDrag = (event?: React.PointerEvent) => {
    if (shapeDragging || editDragIndex !== null || curveDrag !== null) {
      suppressClickRef.current = true;
    }
    if (shapeDragging && editing?.drawing) {
      editing.onFinishShape(event ? eventPoint(event) ?? undefined : undefined);
    }
    dragRef.current = null;
    setDragging(false);
    setEditDragIndex(null);
    setCurveDrag(null);
    setShapeDragging(false);
  };

  const hovered = hoverId ? plots.find((p) => p.id === hoverId) : null;
  const depth = venture.kind === "apartment" ? 8 : 11;
  const manualOnly = requiresManualOverlay(venture);
  const savedCount = plots.filter(hasPlotOutline).length;

  // Empty plot records remain in the schedule, but never reach SVG geometry.
  // A draft is renderable only while it has a real, non-degenerate outline.
  const ordered = useMemo(() => {
    const arr = plots.filter((p) => {
      const poly = editing?.selectedId === p.id && editing.draft.length > 0 ? editing.draft : p.poly;
      return validPolygon(poly);
    });
    if (selectedId) {
      const i = arr.findIndex((p) => p.id === selectedId);
      if (i > -1) arr.push(...arr.splice(i, 1));
    }
    return arr;
  }, [plots, selectedId, editing]);

  return (
    <div className="relative">
      <div
        ref={wrapRef}
        className="relative w-full max-w-full overflow-hidden rounded-lg border border-line bg-[#f8f2e3]"
        style={{ aspectRatio: `${W} / ${H}`, cursor: editing?.drawing ? "crosshair" : dragging ? "grabbing" : view.k > 1 ? "grab" : "default", touchAction: editing?.drawing || editDragIndex !== null || curveDrag !== null || shapeDragging ? "none" : undefined }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={() => { endDrag(); setHoverId(null); }}
        onClickCapture={(event) => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onClick={(event) => {
          if (!editing?.drawing || (editing.tool !== "polygon" && editing.tool !== "curve")) return;
          const point = eventPoint(event);
          if (point) editing.onAddPoint(point);
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMid meet"
          className="block h-full w-full select-none"
          role="group"
          aria-label={`${venture.name} interactive plan`}
          onClick={(e) => {
            if ((e.target as Element).tagName === "svg") onSelect?.(null);
          }}
        >
          <defs>
            <pattern id="hatch-sold" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(150, 32, 22, 0.42)" strokeWidth="1.7" />
            </pattern>
            <pattern id="hatch-hold" width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.1" fill="rgba(96, 38, 200, 0.45)" />
            </pattern>
            <filter id="plot-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.4" floodColor="#3b3222" floodOpacity="0.28" />
            </filter>
            <filter id="sel-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#a8813f" floodOpacity="0.55" />
            </filter>
          </defs>

          <g transform={`translate(${view.tx} ${view.ty}) scale(${view.k})`}>
            {venture.sheetImage ? (
              <image
                href={venture.sheetImage}
                x={0}
                y={0}
                width={W}
                height={H}
                preserveAspectRatio="none"
                style={{ pointerEvents: "none" }}
              />
            ) : (
              <DecorLayer items={decor} />
            )}

            {/* 2.5D extrusion pass — same polygons, offset silhouette underneath */}
            {mode === "volume" && (
              <g aria-hidden="true" style={{ pointerEvents: "none" }}>
                {ordered.map((p) => {
                  const poly = editing?.selectedId === p.id && editing.draft.length > 0 ? editing.draft : p.poly;
                  const pts = poly
                    .map(([x, y]) => `${(x * W).toFixed(1)},${(y * H + depth).toFixed(1)}`)
                    .join(" ");
                  return (
                    <polygon key={`x-${p.id}`} points={pts} fill="rgba(88,78,58,0.34)" />
                  );
                })}
              </g>
            )}

            {ordered.map((p) => {
              const meta = STATUS_META[p.status];
              const isEditing = editing?.selectedId === p.id;
              const poly = isEditing && editing.draft.length > 0 ? editing.draft : p.poly;
              const b = bboxOf(poly);
              const pts = poly.map(([x, y]) => `${(x * W).toFixed(1)},${(y * H).toFixed(1)}`).join(" ");
              const isSel = p.id === selectedId || isEditing;
              const isHover = hoverId === p.id;
              const cx = (b.x1 + b.x2) / 2 * W;
              const cy = (b.y1 + b.y2) / 2 * H;
              const wpx = (b.x2 - b.x1) * W;
              const hpx = (b.y2 - b.y1) * H;
              const fs = clamp(Math.min(wpx, hpx) * 0.28, 7.5, 15);
              const label = p.label;
              return (
                <g
                  key={p.id}
                  className="plot-shape"
                  style={isSel ? { transform: "scale(1.03)" } : undefined}
                  onMouseEnter={(e) => { setHoverId(p.id); moveTip(e); }}
                  onMouseMove={moveTip}
                  onMouseLeave={() => setHoverId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (editing?.drawing) {
                      if (editing.tool !== "polygon" && editing.tool !== "curve") return;
                      const point = eventPoint(e);
                      if (point) editing.onAddPoint(point);
                      return;
                    }
                    if (dragRef.current?.moved) return;
                    onSelect?.(p.id);
                  }}
                  opacity={emphasis && p.status !== emphasis ? 0.22 : 1}
                  role="button"
                  tabIndex={0}
                  aria-label={`${p.label} — ${meta.label}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect?.(p.id); }
                  }}
                >
                  <polygon
                    points={pts}
                    fill={meta.fill}
                    stroke={
                      isSel
                        ? "#8a6a2f"
                        : isHover
                          ? "#1f2a24"
                          : meta.color
                    }
                    strokeOpacity={isSel || isHover ? 1 : 0.85}
                    strokeWidth={isSel ? 3.2 : isHover ? 2.4 : 1.6}
                    filter={isSel ? "url(#sel-glow)" : isHover ? "url(#plot-shadow)" : undefined}
                    style={{ transition: "fill 160ms ease, stroke 160ms ease" }}
                  />
                  {(p.status === "sold" || p.status === "on_hold") && (
                    <polygon points={pts} fill={p.status === "sold" ? "url(#hatch-sold)" : "url(#hatch-hold)"} />
                  )}
                  {(
                    <text
                      x={cx}
                      y={cy + fs * 0.35}
                      textAnchor="middle"
                      fontSize={fs}
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      fontWeight={600}
                      fill="#1b241f"
                      stroke="rgba(255,255,255,0.75)"
                      strokeWidth={0.6}
                      paintOrder="stroke"
                      style={{ pointerEvents: "none" }}
                    >
                      {label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* The quick editor draws on this same transformed canvas, rather
                than a second image with a different coordinate system. */}
            {editing && editing.draft.length > 0 && (
              <g aria-label="Plot outline being edited">
                {editing.drawing && editing.draft.length > 1 && (
                  <polyline
                    points={editing.draft.map(([x, y]) => `${(x * W).toFixed(1)},${(y * H).toFixed(1)}`).join(" ")}
                    fill="none"
                    stroke={STATUS_META[plots.find((p) => p.id === editing.selectedId)?.status ?? "available"].color}
                    strokeWidth={3}
                    strokeDasharray="7 4"
                    pointerEvents="none"
                  />
                )}
                {editing.tool === "curve" && editing.curveAnchors.length >= 3 ? (
                  <>
                    {editing.curveAnchors.map(([x, y], i) => (
                      <g
                        key={`curve-anchor-${i}-${x}-${y}`}
                        pointerEvents={editing.drawing ? "none" : "all"}
                        onPointerDown={(event) => {
                          if (editing.drawing) return;
                          event.preventDefault();
                          event.stopPropagation();
                          event.currentTarget.setPointerCapture?.(event.pointerId);
                          setCurveDrag({ kind: "anchor", index: i });
                        }}
                        onClick={(event) => event.stopPropagation()}
                        style={{ cursor: editing.drawing ? "default" : "grab" }}
                      >
                        <circle cx={x * W} cy={y * H} r={11} fill="white" stroke="#8a6a2f" strokeWidth={2.5} />
                        <text x={x * W} y={y * H + 3.5} textAnchor="middle" fontSize={9} fontWeight={700} fill="#8a6a2f" pointerEvents="none">{i + 1}</text>
                      </g>
                    ))}
                    {!editing.drawing && editing.curveHandles.map(([x, y], i) => {
                      const anchor = editing.curveAnchors[i];
                      return (
                        <g key={`curve-control-${i}-${x}-${y}`}>
                          <line x1={anchor[0] * W} y1={anchor[1] * H} x2={x * W} y2={y * H} stroke="#b88935" strokeWidth={1.5} strokeDasharray="4 3" pointerEvents="none" />
                          <circle
                            cx={x * W} cy={y * H} r={9} fill="#e7c36d" stroke="#76571f" strokeWidth={2}
                            pointerEvents="all"
                            onPointerDown={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              event.currentTarget.setPointerCapture?.(event.pointerId);
                              setCurveDrag({ kind: "control", index: i });
                            }}
                            onClick={(event) => event.stopPropagation()}
                            style={{ cursor: curveDrag?.kind === "control" && curveDrag.index === i ? "grabbing" : "grab" }}
                          />
                          <text x={x * W} y={y * H + 3} textAnchor="middle" fontSize={8} fontWeight={700} fill="#76571f" pointerEvents="none">C</text>
                        </g>
                      );
                    })}
                  </>
                ) : (
                  editing.draft.map(([x, y], i) => (
                    <g
                      key={`edit-corner-${i}-${x}-${y}`}
                      pointerEvents={editing.drawing ? "none" : "all"}
                      onPointerDown={(event) => {
                        if (editing.drawing) return;
                        event.preventDefault();
                        event.stopPropagation();
                        event.currentTarget.setPointerCapture?.(event.pointerId);
                        setEditDragIndex(i);
                      }}
                      onClick={(event) => event.stopPropagation()}
                      style={{ cursor: editing.drawing ? "default" : editDragIndex === i ? "grabbing" : "grab" }}
                    >
                      <circle
                        cx={x * W}
                        cy={y * H}
                        r={10}
                        fill="white"
                        stroke={STATUS_META[plots.find((p) => p.id === editing.selectedId)?.status ?? "available"].color}
                        strokeWidth={2.5}
                      />
                      <text
                        x={x * W}
                        y={y * H + 3.5}
                        textAnchor="middle"
                        fontSize={9}
                        fontWeight={700}
                        fill={STATUS_META[plots.find((p) => p.id === editing.selectedId)?.status ?? "available"].color}
                        pointerEvents="none"
                      >
                        {i + 1}
                      </text>
                    </g>
                  ))
                )}
              </g>
            )}
          </g>
        </svg>

        {/* zoom controls */}
        {!compact && (
          <div className="absolute right-2.5 top-2.5 flex flex-col gap-1 rounded-md border border-line bg-paper/95 p-1 shadow-sm backdrop-blur">
            <button
              onClick={(e) => { e.stopPropagation(); zoomBy(1.4); }}
              className="rounded p-1.5 text-ink-soft hover:bg-paper-2 hover:text-forest"
              aria-label="Zoom in"
            >
              <Plus size={14} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); zoomBy(1 / 1.4); }}
              className="rounded p-1.5 text-ink-soft hover:bg-paper-2 hover:text-forest disabled:opacity-35"
              aria-label="Zoom out"
              disabled={view.k <= 1.01}
            >
              <Minus size={14} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); reset(); }}
              className="rounded p-1.5 text-ink-soft hover:bg-paper-2 hover:text-forest disabled:opacity-35"
              aria-label="Reset view"
              disabled={view.k <= 1.01}
            >
              <Maximize2 size={13} />
            </button>
          </div>
        )}

        {manualOnly && (
          <div
            data-testid="plan-overlay-state"
            className="pointer-events-none absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded border border-line/80 bg-paper/90 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-soft shadow-sm"
          >
            {editing
              ? savedCount === 0
                ? `Source sheet only · 0/${plots.length} Admin overlays`
                : `${savedCount}/${plots.length} Admin overlays saved${ordered.length > savedCount ? " · draft" : ""}`
              : savedCount === 0
                ? "Original source · interactive Plan in preparation"
                : `${savedCount}/${plots.length} interactive plots`}
          </div>
        )}

        {!compact && view.k <= 1.01 && (
          <div className="pointer-events-none absolute bottom-2.5 right-2.5 rounded border border-line/80 bg-paper/80 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-ink-faint">
            scroll to zoom
          </div>
        )}
      </div>

      {/* tooltip — screen-space, so it never distorts with the plan */}
      {hovered && (
        <div
          ref={tipRef}
          className="pointer-events-none fixed left-0 top-0 z-50 max-w-[220px] rounded-md border border-line bg-paper px-2.5 py-2 shadow-lg"
        >
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ background: STATUS_META[hovered.status].color }}
            />
            <span className="font-mono text-[11px] font-semibold text-ink">
              {hovered.unitKind === "flat" ? "Unit " : "Plot "}
              {hovered.label}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-ink-soft">{STATUS_META[hovered.status].label}</p>
          {hovered.dims && (
            <p className="mt-0.5 font-mono text-[10px] text-ink-faint">{hovered.dims}</p>
          )}
        </div>
      )}
    </div>
  );
}
