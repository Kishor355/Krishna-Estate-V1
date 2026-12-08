"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Save, Settings2, X } from "lucide-react";
import type { LayoutPresentation } from "@/lib/types";

const EMPTY: LayoutPresentation = {
  name: "", location: "", city: "", tagline: "", description: "", surveyNo: "", approval: "", totalArea: "",
};

export function LayoutDetailsEditor({ slug, onClose, onSaved }: { slug: string; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<LayoutPresentation>(EMPTY);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [releaseState, setReleaseState] = useState("draft");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/beta/drafts/${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json() as { presentation?: LayoutPresentation; releaseState?: string; error?: string };
        if (!response.ok || !data.presentation) throw new Error(data.error || "Layout details could not be loaded.");
        if (active) { setForm(data.presentation); setReleaseState(data.releaseState ?? "draft"); setReady(true); }
      })
      .catch((reason: unknown) => { if (active) { setError(reason instanceof Error ? reason.message : "Layout details could not be loaded."); setReady(true); } });
    return () => { active = false; };
  }, [slug]);

  const set = (key: keyof LayoutPresentation, value: string) => setForm((old) => ({ ...old, [key]: value }));
  const save = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(null); setMessage(null);
    try {
      const response = await fetch(`/api/beta/drafts/${encodeURIComponent(slug)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: "presentation", value: form }),
      });
      const data = await response.json() as { presentation?: LayoutPresentation; error?: string };
      if (!response.ok || !data.presentation) throw new Error(data.error || "Layout details could not be saved.");
      setForm(data.presentation);
      setMessage("Saved to the working draft. Complete review and publish to update the visitor page.");
      onSaved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Layout details could not be saved."); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-ink/45 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="layout-details-title" className="mx-auto my-4 max-w-3xl rounded-2xl border border-white/30 bg-paper shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
          <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-3 text-forest"><Settings2 size={18} /></span><div><h2 id="layout-details-title" className="font-display text-[22px] font-semibold text-ink">Edit layout details</h2><p className="mt-1 text-[11.5px] leading-relaxed text-ink-soft">Changes join the working release. The original sheet and Actual view are never modified.</p></div></div>
          <button type="button" aria-label="Close layout details" onClick={onClose} disabled={busy} className="rounded-lg border border-line p-2 text-ink-soft hover:bg-paper-2"><X size={16} /></button>
        </div>
        {!ready ? <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-ink-soft"><Loader2 size={16} className="animate-spin" /> Loading details…</div> : (
          <form data-testid="layout-details-form" onSubmit={save} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            <Field label="Layout name" required className="sm:col-span-2"><input data-testid="details-name" required minLength={2} maxLength={160} value={form.name} onChange={(e) => set("name", e.target.value)} className={inputClass} /></Field>
            <Field label="Location" required><input required minLength={2} maxLength={160} value={form.location} onChange={(e) => set("location", e.target.value)} className={inputClass} /></Field>
            <Field label="City" required><input required minLength={2} maxLength={80} value={form.city} onChange={(e) => set("city", e.target.value)} className={inputClass} /></Field>
            <Field label="Short Plan summary" required className="sm:col-span-2"><input required minLength={2} maxLength={240} value={form.tagline} onChange={(e) => set("tagline", e.target.value)} className={inputClass} /></Field>
            <Field label="Description" required className="sm:col-span-2"><textarea required minLength={2} maxLength={4000} rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} className={`${inputClass} resize-y`} /></Field>
            <Field label="Survey number"><input maxLength={160} value={form.surveyNo} onChange={(e) => set("surveyNo", e.target.value)} placeholder="To be confirmed" className={inputClass} /></Field>
            <Field label="Total area"><input maxLength={160} value={form.totalArea} onChange={(e) => set("totalArea", e.target.value)} placeholder="To be confirmed" className={inputClass} /></Field>
            <Field label="Approval / verification note" className="sm:col-span-2"><input maxLength={240} value={form.approval} onChange={(e) => set("approval", e.target.value)} placeholder="To be confirmed" className={inputClass} /></Field>
            <div className="rounded-lg border border-gold/25 bg-gold-soft/30 px-3 py-2.5 text-[11px] leading-relaxed text-[#6e5524] sm:col-span-2">Release state: <strong>{releaseState.replace("_", " ")}</strong>. Details must go through the same Admin review and publication gate as Plan geometry and plot records.</div>
            {error && <p role="alert" className="rounded-lg border border-clay/25 bg-clay/5 px-3 py-2 text-[12px] text-clay sm:col-span-2">{error}</p>}
            {message && <p role="status" className="rounded-lg bg-available/10 px-3 py-2 text-[12px] text-available sm:col-span-2">{message}</p>}
            <div className="flex justify-end gap-2 border-t border-line pt-4 sm:col-span-2"><button type="button" onClick={onClose} className="rounded-lg border border-line px-4 py-2.5 text-[12px] font-medium text-ink-soft hover:bg-paper-2">Close</button><button data-testid="save-layout-details" type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-[12px] font-semibold text-paper hover:bg-forest-2 disabled:opacity-40">{busy ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}{busy ? "Saving…" : "Save layout draft"}</button></div>
          </form>
        )}
      </div>
    </div>
  );
}

const inputClass = "w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-ink-faint/70 focus:border-forest focus:ring-2 focus:ring-forest/10";
function Field({ label, required, className = "", children }: { label: string; required?: boolean; className?: string; children: React.ReactNode }) {
  return <label className={className}><span className="mb-1.5 block text-[11.5px] font-semibold text-ink-soft">{label}{required && <span className="text-clay"> *</span>}</span>{children}</label>;
}
