"use client";

import { CheckCircle2, Map, PenTool } from "lucide-react";
import { useRole } from "./RoleContext";

/** Role-aware readiness messaging; internal production steps stay in Admin UI. */
export function GeometryNotice({ onShowActual, totalPlots, tracedPlots, manualOnly }: {
  onShowActual?: () => void;
  totalPlots: number;
  tracedPlots: number;
  manualOnly: boolean;
}) {
  const { role } = useRole();
  if (!manualOnly || totalPlots === 0) return null;
  const blank = tracedPlots === 0;
  const complete = tracedPlots === totalPlots;
  const admin = role === "admin";
  const Icon = complete ? CheckCircle2 : admin ? PenTool : Map;

  const title = admin
    ? blank ? "No Admin overlays yet" : complete ? `All ${totalPlots} plots have Admin overlays` : `${tracedPlots} of ${totalPlots} Admin overlays saved`
    : blank ? "The interactive Plan is being prepared" : complete ? `All ${totalPlots} plots are interactive` : `${tracedPlots} of ${totalPlots} plots are interactive`;
  const body = admin
    ? blank
      ? "This is the source sheet only — no plot boundaries are invented. Trace or review Smart Engine suggestions before saving each plot."
      : complete
        ? "Plan and 3D use the same saved outlines. Review them against the source before publishing."
        : "Only saved plots are shown. Admin can preview partial 3D; visitor 3D stays locked until every plot is complete and published."
    : blank
      ? "Explore the original source while the interactive Plan and 3D experience are being prepared."
      : complete
        ? "Plan and 3D share the same interactive boundaries. Switch to Actual at any time to compare the original source."
        : "Interactive boundaries are available for the plots shown here. Full-layout 3D becomes available when every plot is ready.";

  return (
    <div data-testid="overlay-progress" className={`mb-2.5 flex items-start gap-2.5 rounded-lg border px-3 py-2.5 ${complete ? "border-available/30 bg-available/[0.06]" : "border-forest/20 bg-forest-3/35"}`} role="status">
      <Icon size={15} className={`mt-0.5 shrink-0 ${complete ? "text-available" : "text-forest"}`} />
      <div className="min-w-0">
        <p className="text-[12px] font-semibold leading-snug text-ink">{title}</p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-soft">
          {body}{onShowActual && <>{" "}<button onClick={onShowActual} className="font-semibold text-forest underline decoration-forest/40 underline-offset-2 hover:decoration-forest">View original plan</button>.</>}
        </p>
      </div>
    </div>
  );
}
