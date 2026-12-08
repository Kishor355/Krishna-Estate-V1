"use client";

import { useEffect, useState } from "react";
import { Check, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { STATUS_META, STATUS_ORDER } from "@/lib/status";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import type { PlotMetadataDraft } from "@/lib/plotMetadataStore";
import type { Plot, PlotStatus } from "@/lib/types";

type Props = {
  plot: Plot | null;
  originalPlot: Plot | null;
  onSave: (draft: PlotMetadataDraft) => void | Promise<void>;
  onReset: () => void | Promise<void>;
};

type Form = {
  label: string;
  areaSqft: string;
  dims: string;
  facing: string;
  status: PlotStatus;
  corner: boolean;
  features: string;
  priceBand: string;
  exactPrice: string;
  listedOn: string;
  updatedDaysAgo: string;
};

function toForm(plot: Plot): Form {
  return {
    label: plot.label,
    areaSqft: plot.areaSqft?.toString() ?? "",
    dims: plot.dims ?? "",
    facing: plot.facing ?? "",
    status: plot.status,
    corner: Boolean(plot.corner),
    features: plot.features.join("\n"),
    priceBand: plot.priceBand ?? "",
    exactPrice: plot.exactPrice ?? "",
    listedOn: plot.listedOn ?? "",
    updatedDaysAgo: String(plot.updatedDaysAgo),
  };
}

/** Admin-only display metadata editing. It never receives an editable owner form. */
export function PlotMetadataEditor({ plot, originalPlot, onSave, onReset }: Props) {
  const [form, setForm] = useState<Form>(() => plot ? toForm(plot) : {
    label: "", areaSqft: "", dims: "", facing: "", status: "available", corner: false,
    features: "", priceBand: "", exactPrice: "", listedOn: "", updatedDaysAgo: "0",
  });
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (plot) setForm(toForm(plot));
    setMessage(null);
    // A plot switch loads that plot. A save/reset updates the form locally;
    // unrelated geometry edits must not erase text being entered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plot?.id]);

  if (!plot) return null;

  const update = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((old) => ({ ...old, [key]: value }));
    setMessage(null);
  };

  const save = () => {
    const label = form.label.trim();
    if (!label) {
      setMessage("Plot name or number is required.");
      return;
    }
    const areaSqft = form.areaSqft.trim() === "" ? null : Number(form.areaSqft);
    const updatedDaysAgo = form.updatedDaysAgo.trim() === "" ? 0 : Number(form.updatedDaysAgo);
    if ((areaSqft !== null && (!Number.isFinite(areaSqft) || areaSqft < 0)) || !Number.isFinite(updatedDaysAgo) || updatedDaysAgo < 0) {
      setMessage("Area and verification age must be valid non-negative numbers.");
      return;
    }
    const features = form.features.split("\n").map((f) => f.trim()).filter(Boolean);
    if (features.length > 5 || features.some((f) => f.length > 120)) {
      setMessage("Use up to five site notes, with no more than 120 characters each.");
      return;
    }
    const draft: PlotMetadataDraft = {
      label,
      areaSqft,
      dims: form.dims.trim() || null,
      facing: form.facing.trim() || null,
      status: form.status,
      corner: form.corner,
      features,
      priceBand: form.priceBand.trim() || null,
      exactPrice: form.exactPrice.trim() || null,
      listedOn: form.listedOn.trim() || null,
      updatedDaysAgo: Math.round(updatedDaysAgo),
    };
    const success = () => setMessage(HOSTED_BETA
      ? "Details saved to the shared Admin draft. Plan, 3D and the plot drawer now use them; Actual is unchanged. Review and publish are still separate."
      : "Details saved on this device. Plan, 3D and the plot drawer now use them; Actual is unchanged.");
    const failure = (error: unknown) => setMessage(error instanceof Error ? error.message : "Could not save these details.");
    try {
      const result = onSave(draft);
      if (result && typeof result.then === "function") {
        setMessage("Saving to the shared Admin draft…");
        void result.then(success).catch(failure);
      } else success();
    } catch (error) { failure(error); }
  };

  const reset = () => {
    const finish = () => {
      if (originalPlot) setForm(toForm(originalPlot));
      setMessage(HOSTED_BETA ? "Shared detail edits reset. The source record and Actual were not changed." : "Local detail edits removed. The source record and Actual were not changed.");
    };
    try {
      const result = onReset();
      if (result && typeof result.then === "function") {
        setMessage("Resetting shared details…");
        void result.then(finish).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Could not reset these details."));
      } else finish();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not reset these details.");
    }
  };

  return (
    <section data-testid="metadata-editor" className="rounded-lg border border-line bg-paper p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-[18px] font-semibold text-ink">Plot details</h3>
          <p className="mt-1 text-[11.5px] leading-relaxed text-ink-soft">
            Edit the display record for <strong className="text-ink">{plot.label}</strong>. These details are shared by Plan, 3D and the drawer.
          </p>
        </div>
        <span className="rounded-full bg-forest-3 px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-forest">
          Plan & 3D only · Actual unchanged
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Plot name / number" htmlFor="metadata-label">
          <input id="metadata-label" data-testid="metadata-label" value={form.label} onChange={(e) => update("label", e.target.value)} maxLength={40} className={inputClass} />
        </Field>
        <Field label="Area (sq ft)" htmlFor="metadata-area">
          <input id="metadata-area" data-testid="metadata-area" type="number" min="0" step="any" value={form.areaSqft} onChange={(e) => update("areaSqft", e.target.value)} className={inputClass} placeholder="e.g. 2400" />
        </Field>
        <Field label="Dimensions" htmlFor="metadata-dims">
          <input id="metadata-dims" data-testid="metadata-dims" value={form.dims} onChange={(e) => update("dims", e.target.value)} maxLength={100} className={inputClass} placeholder="e.g. 40 × 60 ft" />
        </Field>
        <Field label="Facing" htmlFor="metadata-facing">
          <input id="metadata-facing" value={form.facing} onChange={(e) => update("facing", e.target.value)} maxLength={160} className={inputClass} placeholder="e.g. East" />
        </Field>
        <Field label="Status" htmlFor="metadata-status">
          <select id="metadata-status" data-testid="metadata-status" value={form.status} onChange={(e) => update("status", e.target.value as PlotStatus)} className={inputClass}>
            {STATUS_ORDER.map((status) => <option key={status} value={status}>{STATUS_META[status].label}</option>)}
          </select>
        </Field>
        <Field label="Verification age (days)" htmlFor="metadata-verified">
          <input id="metadata-verified" type="number" min="0" step="1" value={form.updatedDaysAgo} onChange={(e) => update("updatedDaysAgo", e.target.value)} className={inputClass} />
        </Field>
        <Field label="Indicative price band" htmlFor="metadata-band">
          <input id="metadata-band" value={form.priceBand} onChange={(e) => update("priceBand", e.target.value)} maxLength={160} className={inputClass} placeholder="e.g. ₹28–31 L" />
        </Field>
        <Field label="Exact asking price (role-gated)" htmlFor="metadata-price">
          <input id="metadata-price" value={form.exactPrice} onChange={(e) => update("exactPrice", e.target.value)} maxLength={160} className={inputClass} placeholder="Only permitted roles see this" />
        </Field>
        <Field label="Listing date" htmlFor="metadata-listed">
          <input id="metadata-listed" value={form.listedOn} onChange={(e) => update("listedOn", e.target.value)} maxLength={160} className={inputClass} placeholder="e.g. 25 Oct 2026" />
        </Field>
        <label className="flex items-center gap-2 self-end rounded border border-line bg-paper-2/50 px-3 py-2.5 text-[12px] text-ink-soft">
          <input type="checkbox" checked={form.corner} onChange={(e) => update("corner", e.target.checked)} className="h-4 w-4 accent-forest" />
          Corner / two-side access
        </label>
      </div>

      <Field label="Site notes — one per line (up to 5)" htmlFor="metadata-features" className="mt-3">
        <textarea id="metadata-features" value={form.features} onChange={(e) => update("features", e.target.value)} rows={4} maxLength={620} className={`${inputClass} resize-y`} placeholder="Open ground in front\nNear the internal road" />
      </Field>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" data-testid="metadata-save" onClick={save} className="inline-flex items-center gap-1.5 rounded bg-forest px-3.5 py-2 text-[12px] font-semibold text-paper hover:bg-forest-2">
          <Save size={13} /> Save details
        </button>
        <button type="button" data-testid="metadata-reset" onClick={reset} className="inline-flex items-center gap-1.5 rounded border border-line px-3 py-2 text-[11.5px] text-ink-soft hover:bg-paper-2">
          <RotateCcw size={12} /> {HOSTED_BETA ? "Reset draft details" : "Reset local details"}
        </button>
        <span className="inline-flex items-center gap-1 text-[10.5px] text-ink-faint"><ShieldCheck size={12} /> Owner/private records are separate</span>
      </div>
      <p className="mt-2 text-[10.5px] leading-relaxed text-ink-faint">
        {HOSTED_BETA
          ? "Shared Admin draft — visible to authorized Admin sessions, not public until a reviewed release is published. Saving details does not change the source transcription, original image, or Actual view."
          : "Browser-local prototype draft — not published or shared with other devices. Saving details does not change the source transcription, original image, or Actual view."}
      </p>
      {message && <p className="mt-2 rounded border border-forest/20 bg-forest-3/40 px-2.5 py-2 text-[11px] leading-relaxed text-forest" role="status"><Check size={12} className="mr-1 inline" />{message}</p>}
    </section>
  );
}

const inputClass = "w-full rounded border border-line bg-paper px-2.5 py-2 text-[12.5px] text-ink outline-none focus:border-forest/50 focus:ring-1 focus:ring-forest/20";

function Field({ label, htmlFor, children, className = "" }: { label: string; htmlFor: string; children: React.ReactNode; className?: string }) {
  return <div className={className}><label htmlFor={htmlFor} className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-faint">{label}</label>{children}</div>;
}
