"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, MessageCircle, Phone, Save, ShieldCheck } from "lucide-react";
import { formatPhoneDisplay, normalizePublicPhone } from "@/lib/contact";
import { useContactSettings } from "./ContactContext";

export function AdminContactSettings() {
  const { settings, ready, hosted, saveSettings } = useContactSettings();
  const [callingNumber, setCallingNumber] = useState(settings.callingNumber);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    setCallingNumber(settings.callingNumber);
    setWhatsappNumber(settings.whatsappNumber);
  }, [ready, settings.callingNumber, settings.whatsappNumber]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    setError(null);
    if (!normalizePublicPhone(callingNumber) || !normalizePublicPhone(whatsappNumber)) {
      setError("Enter valid numbers with a country code, or a ten-digit Indian mobile number.");
      return;
    }
    setBusy(true);
    try {
      await saveSettings({ callingNumber, whatsappNumber });
      setMessage(hosted
        ? "Saved. Visitor contact links now use these numbers."
        : "Saved in this browser prototype. Hosted Admin settings will update the shared website.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The contact settings could not be saved.");
    } finally { setBusy(false); }
  };

  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-paper" data-testid="contact-settings-panel">
      <div className="border-b border-line px-4 py-4 sm:px-5">
        <div className="flex items-center gap-2 text-forest"><Phone size={17} /><h2 className="font-display text-[19px] font-semibold text-ink">Public contact settings</h2></div>
        <p className="mt-1 max-w-[68ch] text-[12px] leading-relaxed text-ink-soft">Set Krishna&apos;s public business contacts. Calling and WhatsApp can use the same number or two different numbers; no deployment is needed after a change.</p>
      </div>
      <form onSubmit={save} className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-[12px] font-medium text-ink-soft">
              <span className="flex items-center gap-1.5"><Phone size={13} /> Calling number</span>
              <input data-testid="admin-calling-number" type="tel" required maxLength={24} value={callingNumber} onChange={(e) => setCallingNumber(e.target.value)} className="mt-2 w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[14px] text-ink outline-none focus:border-forest" placeholder="+91 70206 64909" />
              <span className="mt-1.5 block text-[10.5px] font-normal text-ink-faint">Used by Direct call buttons.</span>
            </label>
            <label className="block text-[12px] font-medium text-ink-soft">
              <span className="flex items-center gap-1.5"><MessageCircle size={13} /> WhatsApp number</span>
              <input data-testid="admin-whatsapp-number" type="tel" required maxLength={24} value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} className="mt-2 w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[14px] text-ink outline-none focus:border-forest" placeholder="+91 70206 64909" />
              <span className="mt-1.5 block text-[10.5px] font-normal text-ink-faint">Used only by WhatsApp links.</span>
            </label>
          </div>
          <div className="mt-4 rounded-xl border border-forest/15 bg-forest-3/35 p-3 text-[11.5px] leading-relaxed text-forest">
            <p className="flex items-start gap-2"><ShieldCheck size={14} className="mt-0.5 shrink-0" /><span>These are Krishna&apos;s intended public business contacts. They do not change owner records, buyer lead details or privacy rules.</span></p>
          </div>
          {message && <p role="status" className="mt-3 flex items-center gap-1.5 text-[12px] text-forest"><Check size={14} />{message}</p>}
          {error && <p role="alert" className="mt-3 rounded-lg bg-clay/5 px-3 py-2 text-[12px] text-clay">{error}</p>}
          <button data-testid="save-contact-settings" type="submit" disabled={!ready || busy} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-[12.5px] font-semibold text-paper hover:bg-forest-2 disabled:opacity-60">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}{busy ? "Saving…" : "Save contact numbers"}
          </button>
        </div>

        <aside className="rounded-xl border border-line bg-paper-2/45 p-4">
          <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.15em] text-ink-faint">Visitor preview</p>
          <div className="mt-3 space-y-3">
            <Preview icon={<Phone size={15} />} label="Direct call" value={formatPhoneDisplay(callingNumber || "—")} />
            <Preview icon={<MessageCircle size={15} />} label="WhatsApp" value={formatPhoneDisplay(whatsappNumber || "—")} />
          </div>
          <p className="mt-4 border-t border-line pt-3 text-[10.5px] leading-relaxed text-ink-faint">A ten-digit Indian mobile is saved with +91 automatically. Other countries require an explicit country code.</p>
        </aside>
      </form>
    </section>
  );
}

function Preview({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="flex items-center gap-3 rounded-lg border border-line bg-paper p-3"><span className="text-forest">{icon}</span><div><p className="text-[11px] text-ink-soft">{label}</p><p className="mt-0.5 text-[13px] font-semibold text-ink">{value}</p></div></div>;
}
