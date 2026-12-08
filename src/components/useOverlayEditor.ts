"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { validPolygon } from "@/lib/overlayStore";
import { requiresManualOverlay } from "@/lib/geometryPolicy";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import { curveHandle, curveOutline, shapePolygon, type CurveControls, type OverlayTool } from "@/lib/overlayTools";
import type { ProjectedPlot } from "@/lib/disclosure";
import type { Point, Venture } from "@/lib/types";

/**
 * The single editing session shared by the full sheet editor and the compact
 * Plan/3D toolbar. Keeping the draft here prevents the two surfaces from
 * silently overwriting one another.
 */
export type OverlayEditorController = ReturnType<typeof useOverlayEditor>;

type Options = {
  venture: Venture;
  plots: ProjectedPlot[];
  onSavePlot: (plotId: string, poly: Point[]) => void | Promise<void>;
  onResetPlot: (plotId: string) => void | Promise<void>;
  onResetAll: () => void | Promise<void>;
};

const samePoints = (a: Point[], b: Point[]) =>
  a.length === b.length && a.every(([x, y], i) => x === b[i]?.[0] && y === b[i]?.[1]);

export function useOverlayEditor({
  venture,
  plots,
  onSavePlot,
  onResetPlot,
  onResetAll,
}: Options) {
  const [selectedId, setSelectedId] = useState(plots[0]?.id ?? "");
  const selected = plots.find((p) => p.id === selectedId) ?? plots[0];
  const [draft, setDraft] = useState<Point[]>(selected?.poly ?? []);
  const [drawing, setDrawing] = useState(false);
  const [tool, setTool] = useState<OverlayTool>("polygon");
  const [curveAnchors, setCurveAnchors] = useState<Point[]>([]);
  const [curveControls, setCurveControls] = useState<CurveControls>({});
  const [message, setMessage] = useState<string | null>(null);
  const shapeStartRef = useRef<Point | null>(null);
  // The local geometry store hydrates after mount. Track the last plot payload
  // so that hydration can update an untouched draft without wiping a draft the
  // operator has already changed. Saves and resets are safe too: in those
  // cases the current draft is intentionally different from the old payload.
  const lastPlotRef = useRef<{ id: string; poly: Point[] }>({
    id: selected?.id ?? "",
    poly: selected?.poly ?? [],
  });

  const originalById = useMemo(
    () => new Map(venture.plots.map((p) => [p.id, p.poly])),
    [venture.plots],
  );

  // A floor or venture change can make the previous selection invalid. Do not
  // reset a draft when a save merely refreshes the plot objects.
  useEffect(() => {
    if (plots.length > 0 && !plots.some((p) => p.id === selectedId)) {
      const first = plots[0];
      setSelectedId(first.id);
      setDraft(first.poly);
      setDrawing(false);
      setTool("polygon");
      setCurveAnchors([]);
      setCurveControls({});
      setMessage(null);
    }
  }, [plots, selectedId]);

  useEffect(() => {
    const first = plots[0];
    setSelectedId(first?.id ?? "");
    setDraft(first?.poly ?? []);
    setDrawing(false);
    setTool("polygon");
    setCurveAnchors([]);
    setCurveControls({});
    setMessage(null);
    // A venture switch is a new editing session; plot updates within one
    // venture must not erase an in-progress draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venture.slug]);

  useEffect(() => {
    const nextId = selected?.id ?? "";
    const nextPoly = selected?.poly ?? [];
    const previous = lastPlotRef.current;
    if (previous.id === nextId && !samePoints(previous.poly, nextPoly)) {
      // Only adopt a changed external payload when the current draft is still
      // the old payload. A drawing or an unsaved adjustment always wins.
      setDraft((current) => samePoints(current, previous.poly) ? nextPoly : current);
    }
    lastPlotRef.current = { id: nextId, poly: nextPoly };
  }, [selected?.id, selected?.poly]);

  const choosePlot = useCallback((id: string) => {
    const next = plots.find((p) => p.id === id);
    if (!next) return;
    setSelectedId(id);
    setDraft(next.poly);
    setDrawing(false);
    setTool("polygon");
    setCurveAnchors([]);
    setCurveControls({});
    setMessage(null);
  }, [plots]);

  const startTool = useCallback((nextTool: OverlayTool) => {
    setTool(nextTool);
    setDraft([]);
    setCurveAnchors([]);
    setCurveControls({});
    setDrawing(true);
    setMessage(
      nextTool === "polygon"
        ? "Click the corners in order on the Plan. Click Close shape when finished."
        : nextTool === "curve"
          ? "Click at least three curve anchors in order, then Close shape. Drag the gold handles to bend edges."
          : "Drag on the original sheet to place the shape. Release when the outline matches the plot.",
    );
  }, []);

  const startDrawing = useCallback(() => startTool("polygon"), [startTool]);

  const addPoint = useCallback((point: Point) => {
    if (!drawing || (tool !== "polygon" && tool !== "curve")) return;
    if (tool === "curve" && curveAnchors.length >= 32) {
      setMessage("A curve can have up to 32 anchors. Close it or undo an anchor before adding more.");
      return;
    }
    if (tool === "curve") setCurveAnchors((old) => [...old, point]);
    setDraft((old) => [...old, point]);
    setMessage(null);
  }, [curveAnchors.length, drawing, tool]);

  const undo = useCallback(() => {
    if (!drawing || (tool !== "polygon" && tool !== "curve")) return;
    if (tool === "curve") setCurveAnchors((old) => old.slice(0, -1));
    setDraft((old) => old.slice(0, -1));
    setMessage(null);
  }, [drawing, tool]);

  const movePoint = useCallback((index: number, point: Point) => {
    setDraft((old) => old.map((oldPoint, i) => i === index ? point : oldPoint));
  }, []);

  const moveCurveAnchor = useCallback((index: number, point: Point) => {
    if (tool !== "curve") return;
    const next = curveAnchors.map((oldPoint, i) => i === index ? point : oldPoint);
    setCurveAnchors(next);
    setDraft(curveOutline(next, curveControls));
  }, [curveAnchors, curveControls, tool]);

  const moveCurveControl = useCallback((index: number, point: Point) => {
    if (tool !== "curve") return;
    const next = { ...curveControls, [index]: point };
    setCurveControls(next);
    setDraft(curveOutline(curveAnchors, next));
  }, [curveAnchors, curveControls, tool]);

  const beginShape = useCallback((point: Point) => {
    if (!drawing || tool === "polygon" || tool === "curve") return;
    shapeStartRef.current = point;
    setDraft([]);
  }, [drawing, tool]);

  const updateShape = useCallback((point: Point) => {
    const start = shapeStartRef.current;
    if (!start || tool === "polygon" || tool === "curve") return;
    setDraft(shapePolygon(tool, start, point, venture.planW, venture.planH));
  }, [tool, venture.planH, venture.planW]);

  const curveHandles = useMemo(
    () => tool === "curve" ? curveAnchors.map((_, index) => curveHandle(curveAnchors, index, curveControls)) : [],
    [curveAnchors, curveControls, tool],
  );

  const canClose = tool === "curve" ? curveAnchors.length >= 3 : draft.length >= 3;
  const canSave = !drawing && validPolygon(draft);
  const hasChanges = selected ? !samePoints(draft, selected.poly) : false;

  const closeShape = useCallback(() => {
    if (!canClose) {
      setMessage(tool === "curve" ? "Add at least three curve anchors before closing the shape." : "Add at least three corners before closing the shape.");
      return;
    }
    if (tool === "curve") setDraft(curveOutline(curveAnchors, curveControls));
    setDrawing(false);
    setMessage(tool === "curve"
      ? "Curve closed. Drag the gold handles to bend an edge, then Save plot."
      : "Shape closed. Check it against the sheet, then Save plot.");
  }, [canClose, curveAnchors, curveControls, tool]);

  const finishShape = useCallback((point?: Point) => {
    const candidate = point && shapeStartRef.current && tool !== "polygon" && tool !== "curve"
      ? shapePolygon(tool, shapeStartRef.current, point, venture.planW, venture.planH)
      : draft;
    if (!validPolygon(candidate)) {
      setMessage("Drag a little farther so the shape has a non-zero area.");
      return;
    }
    shapeStartRef.current = null;
    setDraft(candidate);
    setDrawing(false);
    setMessage("Shape placed. Check it against the sheet, then Save plot.");
  }, [draft, tool, venture.planH, venture.planW]);

  const save = useCallback(() => {
    if (!selected || !canSave) {
      setMessage("Draw a valid shape with at least three corners first.");
      return;
    }
    const success = () => {
      setDrawing(false);
      setMessage(HOSTED_BETA
        ? `Plot ${selected.label} saved to the shared Admin draft. Plan and 3D use this outline; review and publish are still separate.`
        : `Plot ${selected.label} saved on this device. Plan and 3D now use this outline.`);
    };
    const failure = (error: unknown) => setMessage(error instanceof Error ? error.message : "Could not save this shape.");
    try {
      const result = onSavePlot(selected.id, draft);
      if (result && typeof result.then === "function") {
        setMessage("Saving to the shared Admin draft…");
        void result.then(success).catch(failure);
      } else success();
    } catch (error) { failure(error); }
  }, [canSave, draft, onSavePlot, selected]);

  const reset = useCallback(() => {
    if (!selected) return;
    const finish = () => {
      const original = requiresManualOverlay(venture) ? [] : (originalById.get(selected.id) ?? selected.poly);
      setDraft(original);
      setDrawing(false);
      setTool("polygon");
      setCurveAnchors([]);
      setCurveControls({});
      setMessage(requiresManualOverlay(venture)
        ? HOSTED_BETA
          ? `Plot ${selected.label} is blank in the shared draft. Trace its corners from the original sheet to add an overlay.`
          : `Plot ${selected.label} is blank again. Trace its corners from the original sheet to add an overlay.`
        : `Plot ${selected.label} restored to the original prototype outline.`);
    };
    try {
      const result = onResetPlot(selected.id);
      if (result && typeof result.then === "function") {
        setMessage("Resetting the shared Admin draft…");
        void result.then(finish).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Could not reset this shape."));
      } else finish();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not reset this shape.");
    }
  }, [onResetPlot, originalById, selected, venture]);

  const resetAll = useCallback(() => {
    if (!window.confirm(HOSTED_BETA ? "Remove every overlay from the shared Admin draft for this venture?" : "Remove every locally saved overlay for this venture?")) return;
    const finish = () => {
      if (selected) setDraft(requiresManualOverlay(venture) ? [] : (originalById.get(selected.id) ?? selected.poly));
      setDrawing(false);
      setTool("polygon");
      setCurveAnchors([]);
      setCurveControls({});
      setMessage(requiresManualOverlay(venture)
        ? HOSTED_BETA ? "All shared draft overlays removed. This layout is blank until Admin traces plots again." : "All local overlays removed. This layout is blank until Admin traces plots again."
        : "All local overlay edits removed.");
    };
    try {
      const result = onResetAll();
      if (result && typeof result.then === "function") {
        setMessage("Resetting shared overlays…");
        void result.then(finish).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Could not reset overlays."));
      } else finish();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not reset overlays.");
    }
  }, [onResetAll, originalById, selected, venture]);

  const exportJson = useCallback(() => {
    const payload = {
      venture: venture.slug,
      coordinateSystem: "normalized 0..1, origin at top-left of the original sheet",
      representation: "Admin-authored polygon outlines; curves are deterministic sampled outlines",
      planW: venture.planW,
      planH: venture.planH,
      savedOn: new Date().toISOString(),
      storage: HOSTED_BETA ? "shared Admin draft; not published until reviewed release" : "browser-local prototype draft; not published",
      plots: plots.map((p) => ({ id: p.id, label: p.label, poly: p.poly })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${venture.slug}-overlay.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [plots, venture]);

  return {
    plots,
    selectedId: selected?.id ?? "",
    selected,
    draft,
    drawing,
    tool,
    curveAnchors,
    curveControls,
    curveHandles,
    message,
    canClose,
    canSave,
    hasChanges,
    setDraft,
    setDrawing,
    setMessage,
    choosePlot,
    startTool,
    startDrawing,
    addPoint,
    undo,
    movePoint,
    moveCurveAnchor,
    moveCurveControl,
    beginShape,
    updateShape,
    closeShape,
    finishShape,
    save,
    reset,
    resetAll,
    exportJson,
  };
}
