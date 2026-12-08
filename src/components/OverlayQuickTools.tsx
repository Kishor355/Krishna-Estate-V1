"use client";

import { useState } from "react";
import {
  Check, ChevronDown, CircleHelp, Download, Eraser, MousePointer2, PencilRuler,
  RotateCcw, Save, Undo2, X, Square, Triangle, Circle, Spline, FileText,
} from "lucide-react";
import { OVERLAY_TOOL_LABELS, type OverlayTool } from "@/lib/overlayTools";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import type { OverlayEditorController } from "./useOverlayEditor";

/**
 * Small, map-local controls for the same editing session used by the full
 * editor. Every icon has a native tooltip plus a visible-on-focus/tap guide;
 * the buttons therefore remain understandable without reading the README.
 */
export function OverlayQuickTools({
  editor,
  onOpenFullEditor,
  onOpenDetails,
  onClose,
  onEnterPlan,
}: {
  editor: OverlayEditorController;
  onOpenFullEditor: () => void;
  onOpenDetails: () => void;
  onClose: () => void;
  onEnterPlan: () => void;
}) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(true);
  const selected = editor.selected;

  const draw = () => {
    onEnterPlan();
    editor.startDrawing();
  };

  const startTool = (tool: OverlayTool) => {
    onEnterPlan();
    editor.startTool(tool);
  };

  return (
    <div className="sticky top-[72px] z-30 mb-2 rounded-lg border border-forest/25 bg-paper/95 p-2 shadow-md backdrop-blur">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setToolsOpen((open) => !open)}
          className="inline-flex items-center gap-1 rounded-md bg-forest px-2 py-1.5 text-[11px] font-semibold text-paper"
          aria-expanded={toolsOpen}
          title="Show or hide the plot editing tools"
        >
          <PencilRuler size={13} /> Edit plot <ChevronDown size={12} className={toolsOpen ? "rotate-180" : ""} />
        </button>
        <span className="rounded-full bg-gold-soft px-2 py-1 font-mono text-[9px] uppercase tracking-[0.08em] text-[#7d5f22]">
          {HOSTED_BETA ? "Admin · shared draft" : "Admin · local draft"}
        </span>
        <button
          type="button"
          onClick={() => setGuideOpen((open) => !open)}
          className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-md border border-line text-ink-soft hover:bg-paper-2 hover:text-forest"
          aria-label="Open editing guide"
          aria-expanded={guideOpen}
          title="Editing guide — what each tool does"
        >
          <CircleHelp size={15} />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line text-ink-soft hover:bg-paper-2 hover:text-forest"
          aria-label="Close editing tools"
          title="Close editing tools"
        >
          <X size={14} />
        </button>
      </div>

      {toolsOpen && (
        <div className="mt-2 border-t border-line-soft pt-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="sr-only" htmlFor="quick-overlay-plot">Plot to edit</label>
            <select
              id="quick-overlay-plot"
              value={selected?.id ?? ""}
              onChange={(event) => editor.choosePlot(event.target.value)}
              className="max-w-[132px] rounded border border-line bg-paper px-2 py-1.5 text-[11px] text-ink"
              title="Choose the plot whose outline you want to edit"
            >
              {editor.plots.map((plot) => <option key={plot.id} value={plot.id}>Plot {plot.label}</option>)}
            </select>
            <ToolButton label="Draw / redraw" note="Trace this plot on the original sheet" onClick={draw} icon={<MousePointer2 size={14} />} />
            <ToolButton label="Rectangle" note="Drag a rectangle on the Plan" onClick={() => startTool("rectangle")} icon={<Square size={14} />} />
            <ToolButton label="Circle / ellipse" note="Drag a circular or elliptical outline" onClick={() => startTool("circle")} icon={<Circle size={14} />} />
            <ToolButton label="Triangle" note="Drag a triangular outline" onClick={() => startTool("triangle")} icon={<Triangle size={14} />} />
            <ToolButton label="Curve / arc" note="Click anchors, close, then bend edges in the full editor" onClick={() => startTool("curve")} icon={<Spline size={14} />} />
            <ToolButton label="Undo corner" note="Remove the last corner while drawing" onClick={editor.undo} disabled={!editor.drawing || editor.draft.length === 0} icon={<Undo2 size={14} />} />
            <ToolButton label="Close shape" note="Finish the outline after at least 3 corners" onClick={editor.closeShape} disabled={!editor.drawing || !editor.canClose} icon={<Check size={14} />} />
            <ToolButton label="Save plot" note={HOSTED_BETA ? "Save this outline to the shared Admin draft; Plan and 3D will update" : "Save this outline on this device; Plan and 3D will update"} onClick={editor.save} disabled={!editor.canSave} icon={<Save size={14} />} primary />
            <ToolButton label="Reset plot" note={HOSTED_BETA ? "Remove this plot's shared draft overlay; real sheets return to blank" : "Remove this plot's local overlay; real sheets return to blank"} onClick={editor.reset} icon={<RotateCcw size={14} />} />
            <ToolButton label="Clear all" note={HOSTED_BETA ? "Remove every shared draft overlay for this venture after confirmation" : "Remove every local overlay for this venture after confirmation"} onClick={editor.resetAll} icon={<Eraser size={14} />} />
            <ToolButton label="Export JSON" note="Download the saved outlines to transfer a draft" onClick={editor.exportJson} icon={<Download size={14} />} />
            <ToolButton label="Edit plot details" note="Edit name, number, dimensions, status and display notes" onClick={onOpenDetails} icon={<FileText size={14} />} />
            <button
              type="button"
              onClick={onOpenFullEditor}
              className="inline-flex items-center gap-1 rounded-md border border-forest/25 px-2 py-1.5 text-[10.5px] font-semibold text-forest hover:bg-forest-3/60"
              title="Open the larger editor for numbered-corner and curve-handle dragging"
            >
              <PencilRuler size={13} /> Full editor
            </button>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-ink-faint">
            <span>{selected ? `Editing Plot ${selected.label}` : "Choose a plot"}</span>
            <span>{editor.draft.length} corner{editor.draft.length === 1 ? "" : "s"}</span>
            {editor.drawing && <span className="font-semibold text-sale-in-progress">Click corners on the Plan</span>}
            {!editor.drawing && editor.hasChanges && <span className="font-semibold text-sale-in-progress">Unsaved changes</span>}
          </div>
        </div>
      )}

      {guideOpen && (
        <div className="mt-2 rounded-md border border-forest/15 bg-forest-3/35 p-2.5 text-[11px] leading-relaxed text-forest" role="status">
          <p className="font-semibold">Quick editing guide</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-4">
            <li>Choose a plot, then tap <strong>Draw / redraw</strong>.</li>
            <li>On Plan, click its corners in order. Use <strong>Undo corner</strong> for a mistake.</li>
            <li>Tap <strong>Close shape</strong>, check the outline, then <strong>Save plot</strong>.</li>
          </ol>
          <p className="mt-1.5">From 3D, Draw / redraw returns to Plan so you trace on the original sheet. Saved outlines feed both views. For dragging numbered corners, open <strong>Full editor</strong>.</p>
          <p className="mt-1.5 text-forest/70">
            {HOSTED_BETA
              ? "Outlines are saved to the shared Admin draft. They become public only after review and publication. Export JSON for a separate backup."
              : "Drafts stay in this browser only and are not published. Export JSON to transfer them."}
          </p>
        </div>
      )}
      {editor.message && (
        <p className="mt-2 rounded-md border border-forest/15 bg-forest-3/30 px-2 py-1.5 text-[10.5px] leading-relaxed text-forest" role="status">
          {editor.message}
        </p>
      )}
    </div>
  );
}

function ToolButton({
  label,
  note,
  onClick,
  disabled = false,
  primary = false,
  icon,
}: {
  label: string;
  note: string;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  icon: React.ReactNode;
}) {
  const [showTip, setShowTip] = useState(false);
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setShowTip(true)}
      onMouseLeave={() => setShowTip(false)}
      onFocus={() => setShowTip(true)}
      onBlur={() => setShowTip(false)}
    >
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        title={`${label} — ${note}`}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
          primary
            ? "border-available bg-available text-white hover:bg-available/90"
            : "border-line bg-paper text-ink-soft hover:border-forest/30 hover:bg-forest-3/60 hover:text-forest"
        }`}
      >
        {icon}
      </button>
      {showTip && (
        <span className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 block w-max max-w-[190px] -translate-x-1/2 rounded-md border border-line bg-ink px-2 py-1.5 text-center text-[10px] font-normal leading-snug text-paper shadow-lg">
          <strong className="block font-semibold">{label}</strong>
          <span className="mt-0.5 block text-paper/75">{note}</span>
        </span>
      )}
    </span>
  );
}
