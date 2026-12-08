"use client";

import {
  Check, Circle, Download, Eraser, Hexagon, MousePointer2, Pentagon,
  RotateCcw, Save, Spline, Square, Triangle, Undo2, X,
} from "lucide-react";
import { STATUS_META } from "@/lib/status";
import { OVERLAY_TOOL_LABELS, type OverlayTool } from "@/lib/overlayTools";
import type { PlotMetadataDraft } from "@/lib/plotMetadataStore";
import type { Plot, Venture, Point } from "@/lib/types";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import { PlanMap } from "./PlanMap";
import { SmartGridTool } from "./SmartGridTool";
import { PlotMetadataEditor } from "./PlotMetadataEditor";
import type { OverlayEditorController } from "./useOverlayEditor";

type Props = {
  venture: Venture;
  /** The same session used by the compact Plan/3D toolbar. */
  controller: OverlayEditorController;
  savedCount: number;
  onClose: () => void;
  activeTab: "geometry" | "details";
  onTabChange: (tab: "geometry" | "details") => void;
  metadataPlot: Plot | null;
  originalMetadataPlot: Plot | null;
  onSaveMetadata: (draft: PlotMetadataDraft) => void;
  onResetMetadata: () => void;
  onSaveSuggestions: (items: { plotId: string; points: Point[] }[]) => void | Promise<void>;
};

const TOOLS: { id: OverlayTool; icon: React.ReactNode }[] = [
  { id: "polygon", icon: <MousePointer2 size={14} /> },
  { id: "rectangle", icon: <Square size={14} /> },
  { id: "square", icon: <Square size={14} className="stroke-[2.5]" /> },
  { id: "triangle", icon: <Triangle size={14} /> },
  { id: "circle", icon: <Circle size={14} /> },
  { id: "ellipse", icon: <Circle size={14} className="scale-x-125" /> },
  { id: "pentagon", icon: <Pentagon size={14} /> },
  { id: "hexagon", icon: <Hexagon size={14} /> },
  { id: "curve", icon: <Spline size={14} /> },
];

/** Admin-assisted drawing and display-record editing on one shared draft session. */
export function OverlayEditor({
  venture, controller, savedCount, onClose, activeTab, onTabChange,
  metadataPlot, originalMetadataPlot, onSaveMetadata, onResetMetadata, onSaveSuggestions,
}: Props) {
  const {
    plots, selected, selectedId, draft, drawing, message, canClose, canSave,
  } = controller;
  const meta = selected ? STATUS_META[selected.status] : STATUS_META.available;
  const clickTool = controller.tool === "polygon" || controller.tool === "curve";

  if (!selected) return null;

  return (
    <div className="rounded-lg border border-forest/25 bg-paper-2/30 p-2.5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 px-1">
        <div>
          <h2 className="font-display text-[18px] font-semibold text-ink">Draw overlay & edit plot</h2>
          <p className="mt-1 max-w-[68ch] text-[11.5px] leading-relaxed text-ink-soft">
            Admin-controlled Plan and 3D drafts. Choose a geometry tool or update the plot&apos;s displayed details. Nothing here edits the original sheet or Actual view.
          </p>
        </div>
        <button
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded border border-line bg-paper px-2 py-1 text-[11px] text-ink-soft hover:bg-paper-2"
        >
          <X size={12} /> Close editor
        </button>
      </div>

      <div className="mb-3 flex gap-1 border-b border-line px-1" role="tablist" aria-label="Plot editing sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "geometry"}
          data-testid="geometry-tab"
          onClick={() => onTabChange("geometry")}
          className={`border-b-2 px-3 py-2 text-[12px] font-semibold ${activeTab === "geometry" ? "border-forest text-forest" : "border-transparent text-ink-soft hover:text-ink"}`}
        >
          Geometry
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "details"}
          data-testid="details-tab"
          onClick={() => onTabChange("details")}
          className={`border-b-2 px-3 py-2 text-[12px] font-semibold ${activeTab === "details" ? "border-forest text-forest" : "border-transparent text-ink-soft hover:text-ink"}`}
        >
          Plot details
        </button>
      </div>

      {activeTab === "details" ? (
        <PlotMetadataEditor
          plot={metadataPlot}
          originalPlot={originalMetadataPlot}
          onSave={onSaveMetadata}
          onReset={onResetMetadata}
        />
      ) : (
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_225px]">
          <div className="min-w-0">
            <SmartGridTool
              venture={venture}
              plots={plots}
              onSave={onSaveSuggestions}
              onApplied={(plotId, count) => {
                controller.choosePlot(plotId);
                controller.setMessage(HOSTED_BETA
                  ? `${count} Smart Grid suggestions saved to the shared working draft. Select any plot to adjust its outline, then complete review and publication separately.`
                  : `${count} Smart Grid suggestions saved on this device. Select any plot to adjust its outline.`);
              }}
            />
            <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px]">
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 font-mono ${drawing ? "bg-sale-in-progress/15 text-sale-in-progress" : "bg-forest/10 text-forest"}`}>
                <MousePointer2 size={11} /> {drawing ? `${OVERLAY_TOOL_LABELS[controller.tool]} active` : "Choose a tool to edit"}
              </span>
              <span className="text-ink-faint">
                {controller.tool === "curve" ? `${controller.curveAnchors.length} anchors` : `${draft.length} points`}
              </span>
              {controller.hasChanges && !drawing && <span className="font-semibold text-sale-in-progress">Unsaved changes</span>}
            </div>

            <div className="mb-2 grid grid-cols-3 gap-1.5 sm:grid-cols-5" aria-label="Geometry tools">
              {TOOLS.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  data-testid={`tool-${tool.id}`}
                  aria-pressed={controller.tool === tool.id && drawing}
                  onClick={() => controller.startTool(tool.id)}
                  title={`${OVERLAY_TOOL_LABELS[tool.id]} — ${tool.id === "polygon" ? "Click corners in order" : tool.id === "curve" ? "Click anchors, close, then drag gold handles" : "Drag on the sheet to place"}`}
                  className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded border px-1.5 py-1.5 text-[10.5px] font-medium transition-colors ${controller.tool === tool.id && drawing ? "border-forest bg-forest text-paper" : "border-line bg-paper text-ink-soft hover:border-forest/40 hover:bg-forest-3/60 hover:text-forest"}`}
                >
                  {tool.icon}<span>{OVERLAY_TOOL_LABELS[tool.id]}</span>
                </button>
              ))}
            </div>

            <PlanMap
              venture={venture}
              plots={plots}
              selectedId={selectedId}
              onSelect={(id) => { if (id) controller.choosePlot(id); }}
              editing={{
                selectedId,
                draft,
                drawing,
                hasChanges: controller.hasChanges,
                tool: controller.tool,
                curveAnchors: controller.curveAnchors,
                curveHandles: controller.curveHandles,
                onAddPoint: controller.addPoint,
                onMovePoint: controller.movePoint,
                onMoveCurveAnchor: controller.moveCurveAnchor,
                onMoveCurveControl: controller.moveCurveControl,
                onBeginShape: controller.beginShape,
                onUpdateShape: controller.updateShape,
                onFinishShape: controller.finishShape,
              }}
            />
            <p className="mt-1.5 px-1 text-[10.5px] leading-relaxed text-ink-faint">
              {controller.tool === "curve"
                ? "Curve: click anchors in order, Close shape, then drag gold C handles to bend edges. Numbered anchors reposition the curve."
                : clickTool
                  ? "Click corners in order on the original sheet. Use browser zoom for small plots, then Close shape and Save plot."
                  : "Drag on the original sheet to place the shape. Release, check the outline, then Save plot."}
            </p>
          </div>

          <aside className="space-y-3">
            <div className="rounded-lg border border-line bg-paper p-3">
              <label htmlFor="overlay-plot" className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-faint">
                Plot to edit
              </label>
              <select
                id="overlay-plot"
                value={selectedId}
                onChange={(e) => controller.choosePlot(e.target.value)}
                className="mt-1.5 w-full rounded border border-line bg-paper px-2 py-2 text-[13px] text-ink"
              >
                {plots.map((p) => <option key={p.id} value={p.id}>Plot {p.label}</option>)}
              </select>
              <div className="mt-2 flex items-center gap-1.5 text-[11.5px] text-ink-soft">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: meta.color }} />
                {meta.label}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  onClick={controller.undo}
                  disabled={!drawing || !clickTool || draft.length === 0}
                  className="inline-flex items-center justify-center gap-1 rounded border border-line px-2 py-1.5 text-[11px] text-ink-soft hover:bg-paper-2 disabled:opacity-40"
                >
                  <Undo2 size={12} /> Undo
                </button>
                <button
                  onClick={controller.closeShape}
                  disabled={!drawing || !clickTool || !canClose}
                  className="inline-flex items-center justify-center gap-1 rounded border border-line px-2 py-1.5 text-[11px] text-ink-soft hover:bg-paper-2 disabled:opacity-40"
                >
                  <Check size={12} /> Close shape
                </button>
              </div>
              <button
                onClick={controller.save}
                disabled={!canSave}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded bg-available px-3 py-2 text-[12px] font-semibold text-white hover:opacity-90 disabled:opacity-40"
              >
                <Save size={13} /> Save plot
              </button>
              <button
                onClick={controller.reset}
                className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded border border-line px-3 py-1.5 text-[11px] text-ink-soft hover:bg-paper-2"
              >
                <RotateCcw size={12} /> Reset this plot
              </button>
            </div>

            <div className="rounded-lg border border-line bg-paper p-3">
              <p className="text-[11px] leading-relaxed text-ink-soft">
                <strong className="text-ink">{savedCount}</strong> plot{savedCount === 1 ? "" : "s"} have {HOSTED_BETA ? "shared" : "local"} geometry edits.
              </p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-ink-faint">
                {HOSTED_BETA ? "Saved in the working release — review and publication are still separate." : "Saved on this device — prototype only. Not published to other devices."}
              </p>
              <button
                onClick={controller.exportJson}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded border border-line px-2 py-1.5 text-[11px] text-ink-soft hover:bg-paper-2"
              >
                <Download size={12} /> Export overlay JSON
              </button>
              <button
                onClick={controller.resetAll}
                className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded px-2 py-1 text-[10.5px] text-sold hover:bg-sold/5"
              >
                <Eraser size={12} /> {HOSTED_BETA ? "Clear shared Plan draft" : "Clear all local edits"}
              </button>
            </div>

            {message && (
              <p className="rounded-lg border border-forest/20 bg-forest-3/40 px-3 py-2 text-[11px] leading-relaxed text-forest" role="status">
                {message}
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
