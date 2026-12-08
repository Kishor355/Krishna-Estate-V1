"use client";

import { ExternalLink, FileWarning, ScanLine } from "lucide-react";
import { ContactDialog } from "./ContactOptions";
import type { Venture } from "@/lib/types";

const SOURCE_LABEL: Record<string, string> = {
  photo: "photograph of the printed sheet",
  pdf: "supplied PDF",
  cad: "surveyor's CAD drawing",
  manual: "outline drawn on site",
};

/**
 * The original. This exists so a viewer never has to take an Admin overlay on
 * faith: if something looks wrong in Plan or 3D, this is what the sheet
 * actually says, and this is what counts.
 */
export function ActualPlan({
  venture,
  compact = false,
}: {
  venture: Venture;
  /** Fits the card-sized previews on the homepage: image only, no chrome. */
  compact?: boolean;
}) {
  const sourceImage = venture.sourceImage ?? venture.sheetImage;
  if (!sourceImage) {
    if (compact) {
      return (
        <div
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-line bg-paper-2/40 px-4 py-8 text-center"
          style={{ aspectRatio: `${venture.planW} / ${venture.planH}` }}
        >
          <FileWarning size={16} className="text-ink-faint" />
          <p className="text-[11px] font-medium leading-snug text-ink">
            No original plan uploaded yet
          </p>
          <p className="text-[10px] leading-snug text-ink-soft">
            Krishna has not shared this sheet.
          </p>
        </div>
      );
    }
    return (
      <div className="flex min-h-[440px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line bg-paper-2/40 px-6 py-16 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper">
          <FileWarning size={19} className="text-ink-faint" />
        </div>
        <p className="max-w-[38ch] text-[13.5px] font-medium leading-snug text-ink">
          No original plan uploaded for this venture yet.
        </p>
        <p className="max-w-[42ch] text-[12px] leading-relaxed text-ink-soft">
          The interactive Plan and 3D experience need an original source for
          comparison. Until that document is shared here, ask Krishna for the
          supplied layout before relying on any plot boundary.
        </p>
        <ContactDialog
          label="Ask Krishna for the plan"
          context={{ ventureSlug: venture.slug, ventureName: venture.name, message: `Please share the supplied layout plan for ${venture.name}.` }}
          className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-forest px-3.5 py-2 text-[12.5px] font-semibold text-paper transition-colors hover:bg-forest-2"
        />
      </div>
    );
  }

  const how = venture.tracedFrom ? SOURCE_LABEL[venture.tracedFrom] : "uploaded document";

  if (compact) {
    return (
      <div className="overflow-hidden rounded-lg border border-line bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={sourceImage}
          alt={`Original layout sheet for ${venture.name}`}
          className="block w-full"
          style={{ aspectRatio: `${venture.planW} / ${venture.planH}` }}
        />
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-line bg-paper-2/40 p-2.5">
      <div className="relative overflow-hidden rounded border border-line bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={sourceImage}
          alt={`Original layout sheet for ${venture.name}`}
          className="block w-full"
          style={{ aspectRatio: `${venture.planW} / ${venture.planH}` }}
        />
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3 px-1 pt-2.5">
        <div className="flex items-start gap-2">
          <ScanLine size={13} className="mt-0.5 shrink-0 text-gold" />
          <div>
            <p className="text-[11.5px] font-medium text-ink">
              Unmodified original — nothing on this image was redrawn.
            </p>
            <p className="mt-0.5 text-[11px] text-ink-soft">
              Source: {how}
              {venture.tracedFrom === "photo" ? ", as supplied by Krishna" : ""}. This
              unmodified document remains the reference for checking the interactive Plan.
            </p>
          </div>
        </div>
        <a
          href={sourceImage}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded border border-line bg-paper px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft transition-colors hover:text-forest"
        >
          full size <ExternalLink size={10} />
        </a>
      </div>
    </div>
  );
}
