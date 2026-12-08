"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Lock, Send, X } from "lucide-react";
import type { EnquiryContext } from "@/lib/contact";
import { HOSTED_BETA } from "@/lib/hostedConfig";

const initialFields = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  message: "",
  consent: false,
  company: "",
};

export function EnquiryForm({ context = {}, onClose }: { context?: EnquiryContext; onClose: () => void }) {
  const [fields, setFields] = useState(initialFields);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const subject = context.plotLabel && context.ventureName
    ? `${context.plotLabel} · ${context.ventureName}`
    : context.ventureName ?? "General property enquiry";

  const set = <K extends keyof typeof initialFields>(key: K, value: (typeof initialFields)[K]) => {
    setFields((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!HOSTED_BETA) {
      setReference(`DEMO-${Date.now().toString(36).toUpperCase()}`);
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/beta/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          ventureSlug: context.ventureSlug,
          plotId: context.plotId,
          message: fields.message || enquiryStartingPoint(context),
        }),
      });
      const data = await response.json() as { reference?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Your enquiry could not be recorded. Please try again or use WhatsApp.");
      if (!data.reference) throw new Error("The enquiry reference was not returned. Please contact Krishna directly.");
      setReference(data.reference);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your enquiry could not be recorded.");
    } finally {
      setBusy(false);
    }
  };

  if (reference) {
    return (
      <div className="p-6 text-center sm:p-8" role="status" data-testid="enquiry-success">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-available/10 text-available"><Check size={23} /></span>
        <h2 className="mt-4 font-display text-[25px] font-semibold text-ink">Demo enquiry complete.</h2>
        <p className="mx-auto mt-2 max-w-[42ch] text-[13px] leading-relaxed text-ink-soft">
          Thank you, {fields.firstName.trim()}. This local UI preview does not send or save your details; this is only a demonstration.
        </p>
        <div className="mx-auto mt-5 max-w-[280px] rounded-xl border border-forest/15 bg-forest-3/45 px-4 py-3">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-ink-faint">Enquiry reference</p>
          <p className="mt-1 font-display text-[22px] font-semibold text-forest" data-testid="enquiry-reference">{reference}</p>
        </div>
        <button type="button" onClick={onClose} className="mt-6 rounded-lg bg-forest px-5 py-2.5 text-[13px] font-semibold text-paper hover:bg-forest-2">Done</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="p-5 sm:p-6" data-testid="guest-enquiry-form">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">Private enquiry to Krishna</p>
          <h2 id="enquiry-form-title" className="mt-1.5 font-display text-[25px] font-semibold tracking-tight text-ink">Tell us how to reach you.</h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">No account needed. Your details go only to Krishna&apos;s private Leads inbox.</p>
        </div>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Close enquiry form" className="rounded-lg border border-line p-2 text-ink-soft hover:bg-paper-2"><X size={16} /></button>
      </div>

      <div className="mt-4 rounded-lg border border-line bg-paper-2/45 px-3 py-2.5 text-[12px] text-ink-soft">
        Interested in: <strong className="font-semibold text-ink">{subject}</strong>
      </div>

      <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
        <Field label="First name" required>
          <input data-testid="enquiry-first-name" required maxLength={80} autoComplete="given-name" value={fields.firstName} onChange={(e) => set("firstName", e.target.value)} className={inputClass} placeholder="First name" />
        </Field>
        <Field label="Last name" required>
          <input data-testid="enquiry-last-name" required maxLength={80} autoComplete="family-name" value={fields.lastName} onChange={(e) => set("lastName", e.target.value)} className={inputClass} placeholder="Last name" />
        </Field>
        <Field label="Phone number" required hint="Indian mobiles can be entered without +91">
          <input data-testid="enquiry-phone" required maxLength={24} autoComplete="tel" inputMode="tel" value={fields.phone} onChange={(e) => set("phone", e.target.value)} className={inputClass} placeholder="+91 98765 43210" />
        </Field>
        <Field label="Email (optional)">
          <input data-testid="enquiry-email" type="email" maxLength={160} autoComplete="email" value={fields.email} onChange={(e) => set("email", e.target.value)} className={inputClass} placeholder="you@example.com" />
        </Field>
        <Field label="Message" required wide>
          <textarea data-testid="enquiry-message" required maxLength={4000} rows={4} value={fields.message} onChange={(e) => set("message", e.target.value)} className={`${inputClass} resize-y`} placeholder={enquiryStartingPoint(context)} />
        </Field>
        <div className="hidden" aria-hidden="true">
          <label>Company<input tabIndex={-1} autoComplete="off" value={fields.company} onChange={(e) => set("company", e.target.value)} /></label>
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-paper px-3 py-3 text-[12px] leading-relaxed text-ink-soft">
        <input data-testid="enquiry-consent" type="checkbox" required checked={fields.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-forest" />
        <span>I agree that Krishna Estates may contact me about this enquiry using the phone number or email I provided.</span>
      </label>

      {error && <p role="alert" className="mt-3 rounded-lg border border-clay/25 bg-clay/5 px-3 py-2.5 text-[12px] leading-relaxed text-clay">{error}</p>}

      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center justify-center gap-1.5 text-[10.5px] text-ink-faint sm:justify-start"><Lock size={11} /> Buyer details stay private. Owner contact is never shared.</p>
        <button data-testid="submit-enquiry" type="submit" disabled={busy} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-forest px-5 py-3 text-[13px] font-semibold text-paper hover:bg-forest-2 disabled:opacity-60">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}{busy ? "Recording enquiry…" : "Send enquiry"}
        </button>
      </div>
    </form>
  );
}

export function EnquiryFormDialog({ context, onClose }: { context?: EnquiryContext; onClose: () => void }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="enquiry-form-title" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="max-h-[94dvh] w-full max-w-[680px] overflow-y-auto rounded-t-2xl bg-paper shadow-2xl sm:rounded-2xl">
        <EnquiryForm context={context} onClose={onClose} />
      </div>
    </div>
  );
}

function enquiryStartingPoint(context: EnquiryContext) {
  if (context.message) return context.message;
  if (context.plotLabel && context.ventureName) return `I'm interested in ${context.plotLabel} at ${context.ventureName}. Please contact me with more details.`;
  if (context.ventureName) return `I'm interested in ${context.ventureName}. Please contact me with more details.`;
  return "I'm looking for a property. Please contact me to discuss my requirements.";
}

function Field({ label, required, hint, wide, children }: { label: string; required?: boolean; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-[11.5px] font-medium text-ink-soft ${wide ? "sm:col-span-2" : ""}`}>
      <span>{label}{required && <span className="text-clay"> *</span>}</span>
      <span className="mt-1.5 block">{children}</span>
      {hint && <span className="mt-1 block text-[10px] font-normal text-ink-faint">{hint}</span>}
    </label>
  );
}

const inputClass = "w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[13px] font-normal text-ink outline-none placeholder:text-ink-faint focus:border-forest focus:ring-2 focus:ring-forest/10";
