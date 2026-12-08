"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, AlertTriangle } from "lucide-react";
import { hasPlotOutline } from "@/lib/geometryPolicy";
import { STATUS_META } from "@/lib/status";
import type { ProjectedPlot } from "@/lib/disclosure";
import { useRole } from "./RoleContext";

/**
 * Plot metadata remains available before geometry exists. The overlay column
 * reports only whether a drawable polygon is saved; it is not an accuracy audit.
 */
export function PlotSchedule({
  plots,
  manualOnly = false,
}: {
  plots: ProjectedPlot[];
  manualOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { role } = useRole();
  const admin = role === "admin";
  const traced = plots.filter(hasPlotOutline).length;
  const missing = plots.length - traced;

  return (
    <div className="mt-3 overflow-hidden rounded-lg border border-line bg-paper">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-paper-2"
        aria-expanded={open}
      >
        <ChevronDown
          size={13}
          className={`shrink-0 text-ink-faint transition-transform ${open ? "" : "-rotate-90"}`}
        />
        <span className="text-[12.5px] font-semibold text-ink">Plot schedule</span>
        <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-faint">
          {plots.length} plots
        </span>
        {manualOnly ? (
          missing > 0 ? (
            <span className="ml-auto flex items-center gap-1 rounded-full bg-sale-in-progress/12 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-sale-in-progress">
              <AlertTriangle size={10} /> {traced}/{plots.length} {admin ? "overlays" : "interactive"}
            </span>
          ) : (
            <span className="ml-auto flex items-center gap-1 rounded-full bg-available/12 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-available">
              <CheckCircle2 size={10} /> {admin ? "all overlays saved" : "all plots interactive"}
            </span>
          )
        ) : (
          <span className="ml-auto rounded-full bg-paper-2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-faint">
            sample geometry
          </span>
        )}
      </button>

      {open && (
        <div className="max-h-[420px] min-w-0 overflow-auto border-t border-line">
          <table className="w-full min-w-[560px] border-collapse text-[11.5px]">
            <thead className="sticky top-0 bg-paper-2">
              <tr className="text-left font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-faint">
                <th className="px-3 py-1.5 font-medium">Plot</th>
                <th className="px-2 py-1.5 font-medium">Type</th>
                <th className="px-2 py-1.5 font-medium">Size</th>
                <th className="px-2 py-1.5 text-right font-medium">Sq ft</th>
                <th className="px-2 py-1.5 font-medium">{admin ? "Overlay" : "Plan"}</th>
                <th className="px-3 py-1.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {plots.map((p) => {
                const drawn = hasPlotOutline(p);
                const meta = STATUS_META[p.status];
                return (
                  <tr key={p.id} className="border-t border-line/60">
                    <td className="px-3 py-1 font-mono font-semibold text-ink">{p.label}</td>
                    <td className="px-2 py-1 text-ink-soft">{p.unitKind}</td>
                    <td className="px-2 py-1 text-ink-soft">{p.dims ?? "—"}</td>
                    <td className="px-2 py-1 text-right font-mono text-ink-soft">
                      {p.areaSqft ? Math.round(p.areaSqft) : "—"}
                    </td>
                    <td className="px-2 py-1">
                      <span className={`font-mono text-[10px] font-semibold ${drawn ? "text-available" : "text-sale-in-progress"}`}>
                        {drawn ? (admin ? manualOnly ? "Saved" : "Present" : "Interactive") : admin ? "Missing" : "Pending"}
                      </span>
                    </td>
                    <td className="px-3 py-1">
                      <span className="flex items-center gap-1 text-ink-soft">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                        {meta.short}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="border-t border-line/60 px-3 py-2 text-[10.5px] leading-relaxed text-ink-faint">
            {admin ? "Overlay presence is not a survey-accuracy certificate. Compare Admin drawings with the original sheet before publishing." : "Interactive boundaries support exploration, not survey certification. Refer to the original source and Krishna for verification."}
          </p>
        </div>
      )}
    </div>
  );
}
