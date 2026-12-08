"use client";

import { Compass, Cuboid, ScanLine } from "lucide-react";

export type ViewMode = "plan" | "3d" | "actual";

/** Plan, 3D and the untouched source sheet share one reachable view switch. */
export function ViewToggle({
  mode,
  onChange,
  size = "md",
  className = "",
  show3d = true,
  showActual = true,
  disable3d = false,
  disabled3dReason = "3D is available after Admin saves plot overlays.",
}: {
  mode: ViewMode;
  onChange: (m: ViewMode) => void;
  size?: "sm" | "md";
  className?: string;
  show3d?: boolean;
  showActual?: boolean;
  /** Keep the 3D option visible but explain why it is not available yet. */
  disable3d?: boolean;
  disabled3dReason?: string;
}) {
  const text = size === "sm" ? "text-[10px]" : "text-[11px]";
  const icon = size === "sm" ? 10 : 11;
  const base = `flex items-center gap-1 rounded px-2 py-1.5 sm:py-1 ${text} transition-colors`;
  const on = "bg-forest text-paper";
  const off = "text-ink-soft hover:bg-paper-2";

  return (
    <div className={`flex rounded-md border border-line bg-paper/95 p-0.5 shadow-sm backdrop-blur ${className}`}>
      <button
        type="button"
        onClick={() => onChange("plan")}
        aria-label="Plan"
        aria-pressed={mode === "plan"}
        className={`${base} ${mode === "plan" ? on : off}`}
      >
        <Compass size={icon} /> Plan
      </button>
      {show3d && (
        <button
          type="button"
          onClick={() => { if (!disable3d) onChange("3d"); }}
          aria-label="3D"
          aria-pressed={mode === "3d"}
          aria-disabled={disable3d || undefined}
          disabled={disable3d}
          title={disable3d ? disabled3dReason : "Walk around the site in 3D"}
          className={`${base} ${mode === "3d" ? on : off} disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent`}
        >
          <Cuboid size={icon} /> 3D
        </button>
      )}
      {showActual && (
        <button
          type="button"
          onClick={() => onChange("actual")}
          aria-label="Actual"
          aria-pressed={mode === "actual"}
          title="The original sheet, exactly as supplied"
          className={`${base} ${mode === "actual" ? on : off}`}
        >
          <ScanLine size={icon} /> Actual
        </button>
      )}
    </div>
  );
}
