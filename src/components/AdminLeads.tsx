"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, ChevronRight, ClipboardList,
  Clock3, Inbox, Loader2, Mail, MessageCircle, Phone, Plus, Search, Trash2, X,
} from "lucide-react";
import { formatPhoneDisplay, telephoneHref, whatsappHref } from "@/lib/contact";

type VentureOption = { slug: string; name: string; location: string };
type LeadNote = { id: string; note: string; createdAt: string; createdBy: string | null };
type Lead = {
  id: string;
  reference: string;
  requesterName: string;
  requesterContact: string;
  requesterEmail: string | null;
  message: string;
  channel: "web" | "krishna_whatsapp" | "phone";
  status: string;
  ventureSlug: string | null;
  ventureName: string | null;
  plotLabel: string | null;
  nextFollowUpOn: string | null;
  contactConsentAt: string | null;
  createdAt: string;
  answeredAt: string | null;
  notes: LeadNote[];
};
type Summary = { total: number; new: number; followUp: number; converted: number };

const emptySummary: Summary = { total: 0, new: 0, followUp: 0, converted: 0 };
const statuses = [
  ["new", "New"], ["contacted", "Contacted"], ["follow_up", "Follow-up"],
  ["converted", "Converted"], ["closed", "Closed"], ["spam", "Spam"], ["qualified", "Qualified (legacy)"],
] as const;

export function AdminLeads({ ventures }: { ventures: VentureOption[] }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [channel, setChannel] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const pageSize = 20;

  const load = useCallback(async () => {
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if (search) params.set("search", search);
      if (status !== "all") params.set("status", status);
      if (channel !== "all") params.set("channel", channel);
      const response = await fetch(`/api/beta/enquiries?${params}`, { cache: "no-store" });
      const data = await response.json() as { leads?: Lead[]; total?: number; summary?: Summary; error?: string };
      if (!response.ok) throw new Error(data.error || "Leads could not be loaded.");
      setLeads(data.leads ?? []);
      setTotal(data.total ?? 0);
      setSummary(data.summary ?? emptySummary);
      setSelected((current) => current ? (data.leads ?? []).find((lead) => lead.id === current.id) ?? null : null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Leads could not be loaded.");
    } finally { setReady(true); }
  }, [page, search, status, channel]);

  useEffect(() => { void load(); }, [load]);

  const created = (reference: string) => {
    setAddOpen(false);
    setNotice(`Lead ${reference} added to the private inbox.`);
    if (page !== 1) setPage(1); else void load();
  };

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <section className="mt-5" data-testid="admin-leads-panel">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="New leads" value={summary.new} detail="Waiting for first contact" icon={<Inbox size={17} />} />
        <Stat label="Follow-up" value={summary.followUp} detail="Conversations to continue" icon={<Clock3 size={17} />} />
        <Stat label="Converted" value={summary.converted} detail="Moved towards business" icon={<Check size={17} />} />
        <Stat label="All recorded leads" value={summary.total} detail="Across every channel" icon={<ClipboardList size={17} />} />
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-paper">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
          <div>
            <h2 className="font-display text-[19px] font-semibold text-ink">Leads inbox</h2>
            <p className="mt-0.5 text-[11.5px] text-ink-soft">Private buyer contacts, property interest and follow-up history.</p>
          </div>
          <button data-testid="add-lead-open" type="button" onClick={() => { setAddOpen(true); setNotice(null); }} className="inline-flex items-center gap-2 rounded-lg bg-forest px-3.5 py-2.5 text-[12px] font-semibold text-paper hover:bg-forest-2"><Plus size={14} /> Add lead manually</button>
        </div>

        <form className="grid gap-2.5 border-b border-line bg-paper-2/35 p-3.5 sm:grid-cols-[1fr_170px_170px_auto]" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(query.trim()); }}>
          <label className="relative">
            <span className="sr-only">Search leads</span><Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input data-testid="lead-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, phone or reference…" className="w-full rounded-lg border border-line bg-paper py-2.5 pl-9 pr-3 text-[12px] outline-none focus:border-forest" />
          </label>
          <select aria-label="Filter lead status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-paper px-3 py-2.5 text-[12px] text-ink-soft">
            <option value="all">All statuses</option>{statuses.filter(([value]) => value !== "qualified").map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select aria-label="Filter lead source" value={channel} onChange={(e) => { setChannel(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-paper px-3 py-2.5 text-[12px] text-ink-soft">
            <option value="all">All sources</option><option value="web">Web form</option><option value="krishna_whatsapp">WhatsApp</option><option value="phone">Phone</option>
          </select>
          <button type="submit" className="rounded-lg border border-line bg-paper px-4 py-2.5 text-[12px] font-semibold text-forest hover:bg-forest-3/40">Search</button>
        </form>

        {notice && <p role="status" className="border-b border-line bg-forest-3/35 px-4 py-2.5 text-[12px] text-forest">{notice}</p>}
        {!ready ? <Loading /> : error ? <div className="p-8 text-center"><p className="text-[12px] text-clay" role="alert">{error}</p><button onClick={() => void load()} className="mt-3 rounded-lg border border-line px-3 py-2 text-[12px]">Try again</button></div> : leads.length === 0 ? (
          <div className="p-10 text-center"><Inbox size={25} className="mx-auto text-gold" /><h3 className="mt-3 font-display text-[18px] font-semibold text-ink">No leads here yet</h3><p className="mt-1 text-[12px] text-ink-soft">New form submissions will appear here. You can also record a genuine WhatsApp or phone conversation manually.</p></div>
        ) : (
          <div className="divide-y divide-line-soft">
            {leads.map((lead) => <LeadRow key={lead.id} lead={lead} onOpen={() => setSelected(lead)} />)}
          </div>
        )}
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[11px] text-ink-soft">
          <span>{total} lead{total === 1 ? "" : "s"} · page {Math.min(page, pageCount)} of {pageCount}</span>
          <div className="flex gap-2">
            <button aria-label="Previous leads page" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-md border border-line p-1.5 disabled:opacity-40"><ArrowLeft size={13} /></button>
            <button aria-label="Next leads page" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="rounded-md border border-line p-1.5 disabled:opacity-40"><ArrowRight size={13} /></button>
          </div>
        </div>
      </div>

      {selected && <LeadDetail lead={selected} onClose={() => setSelected(null)} onSaved={async (message) => { setNotice(message); await load(); }} onDeleted={async () => { setSelected(null); setNotice("Spam lead deleted."); await load(); }} />}
      {addOpen && <ManualLeadDialog ventures={ventures} onClose={() => setAddOpen(false)} onCreated={created} />}
    </section>
  );
}

function LeadRow({ lead, onOpen }: { lead: Lead; onOpen: () => void }) {
  return (
    <button type="button" data-testid={`lead-row-${lead.reference}`} onClick={onOpen} className="flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-forest-3/25 sm:px-5">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper-2 text-forest"><ChannelIcon channel={lead.channel} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2"><strong className="text-[13.5px] text-ink">{lead.requesterName}</strong><StatusBadge status={lead.status} /><span className="font-mono text-[9px] text-ink-faint">{lead.reference}</span></span>
        <span className="mt-1 block text-[11.5px] text-ink-soft">{formatPhoneDisplay(lead.requesterContact)}{lead.ventureName ? ` · ${lead.ventureName}` : " · General enquiry"}{lead.plotLabel ? ` · ${lead.plotLabel}` : ""}</span>
        <span className="mt-1.5 line-clamp-2 block text-[12px] leading-relaxed text-ink-soft">{lead.message}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2 text-[10px] text-ink-faint"><span className="hidden sm:inline">{formatDate(lead.createdAt)}</span><ChevronRight size={14} /></span>
    </button>
  );
}

function LeadDetail({ lead, onClose, onSaved, onDeleted }: { lead: Lead; onClose: () => void; onSaved: (message: string) => Promise<void>; onDeleted: () => Promise<void> }) {
  const [status, setStatus] = useState(lead.status);
  const [followUp, setFollowUp] = useState(lead.nextFollowUpOn ?? "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);

  const save = async () => {
    setBusy(true); setError(null);
    try {
      const response = await fetch(`/api/beta/enquiries/${lead.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, nextFollowUpOn: followUp || null, note }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "The lead could not be updated.");
      setNote("");
      await onSaved(`${lead.reference} updated.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The lead could not be updated."); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(`Permanently delete spam lead ${lead.reference}? This cannot be undone.`)) return;
    setBusy(true); setError(null);
    try {
      const response = await fetch(`/api/beta/enquiries/${lead.id}`, { method: "DELETE" });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "The spam lead could not be deleted.");
      await onDeleted();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The spam lead could not be deleted."); setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-end bg-ink/45 backdrop-blur-sm sm:items-stretch" role="dialog" aria-modal="true" aria-label={`Lead ${lead.reference}`}>
      <aside className="flex max-h-[95dvh] w-full max-w-[560px] flex-col overflow-y-auto bg-paper shadow-2xl sm:max-h-none sm:h-full">
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <div><p className="font-mono text-[10px] uppercase tracking-[0.15em] text-gold">{lead.reference} · {channelLabel(lead.channel)}</p><h2 className="mt-1 font-display text-[25px] font-semibold text-ink">{lead.requesterName}</h2><p className="mt-1 text-[12px] text-ink-soft">Received {formatDate(lead.createdAt)}</p></div>
          <button aria-label="Close lead" onClick={onClose} className="rounded-lg border border-line p-2 text-ink-soft"><X size={16} /></button>
        </div>
        <div className="flex-1 space-y-5 p-5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <a data-testid="lead-call" href={telephoneHref(lead.requesterContact)} className="flex items-center justify-center gap-2 rounded-lg bg-forest px-3 py-2.5 text-[12px] font-semibold text-paper"><Phone size={14} /> Call</a>
            <a href={whatsappHref(lead.requesterContact, `Hi ${lead.requesterName}, this is Krishna from Krishna Estates regarding your enquiry ${lead.reference}.`)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-lg border border-line px-3 py-2.5 text-[12px] font-semibold text-ink-soft"><MessageCircle size={14} /> WhatsApp</a>
            {lead.requesterEmail ? <a href={`mailto:${lead.requesterEmail}?subject=${encodeURIComponent(`Your Krishna Estates enquiry ${lead.reference}`)}`} className="flex items-center justify-center gap-2 rounded-lg border border-line px-3 py-2.5 text-[12px] font-semibold text-ink-soft"><Mail size={14} /> Email</a> : <span className="flex items-center justify-center rounded-lg border border-dashed border-line px-3 py-2.5 text-[11px] text-ink-faint">No email provided</span>}
          </div>
          <section className="rounded-xl border border-line bg-paper-2/40 p-4">
            <h3 className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-faint">Contact & interest</h3>
            <p className="mt-2 text-[14px] font-semibold text-ink" data-testid="lead-phone">{formatPhoneDisplay(lead.requesterContact)}</p>
            {lead.requesterEmail && <p className="mt-1 text-[12px] text-ink-soft">{lead.requesterEmail}</p>}
            <p className="mt-3 text-[12px] text-ink-soft">{lead.ventureName ?? "General property enquiry"}{lead.plotLabel ? ` · ${lead.plotLabel}` : ""}</p>
            <p className="mt-3 whitespace-pre-wrap border-t border-line pt-3 text-[13px] leading-relaxed text-ink">{lead.message}</p>
          </section>
          <section>
            <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-ink"><CalendarDays size={14} /> Follow-up</h3>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <label className="text-[11px] text-ink-soft">Status<select data-testid="lead-status" value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1.5 w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[12px]">{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label className="text-[11px] text-ink-soft">Next follow-up date<input data-testid="lead-follow-up" type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} className="mt-1.5 w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[12px]" /></label>
            </div>
          </section>
          <section>
            <h3 className="text-[12px] font-semibold text-ink">Private notes</h3>
            <div className="mt-2 space-y-2">
              {lead.notes.length === 0 ? <p className="rounded-lg border border-dashed border-line p-3 text-[11.5px] text-ink-faint">No notes yet. Add the outcome of a call or WhatsApp conversation.</p> : lead.notes.map((item) => <div key={item.id} className="rounded-lg border border-line bg-paper-2/40 p-3"><p className="whitespace-pre-wrap text-[12px] leading-relaxed text-ink">{item.note}</p><p className="mt-1.5 text-[9.5px] text-ink-faint">{formatDate(item.createdAt)}</p></div>)}
            </div>
            <textarea data-testid="lead-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} rows={3} placeholder="Add a private follow-up note…" className="mt-2 w-full rounded-lg border border-line bg-paper p-3 text-[12px] outline-none focus:border-forest" />
          </section>
          {error && <p role="alert" className="rounded-lg bg-clay/5 p-3 text-[12px] text-clay">{error}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper p-4">
          {lead.status === "spam" ? <button data-testid="delete-spam-lead" type="button" disabled={busy} onClick={() => void remove()} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-clay"><Trash2 size={13} /> Delete spam permanently</button> : <span className="text-[10px] text-ink-faint">Only Admin can see this lead.</span>}
          <button data-testid="save-lead" type="button" disabled={busy} onClick={() => void save()} className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-[12px] font-semibold text-paper disabled:opacity-60">{busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Save lead</button>
        </div>
      </aside>
    </div>
  );
}

function ManualLeadDialog({ ventures, onClose, onCreated }: { ventures: VentureOption[]; onClose: () => void; onCreated: (reference: string) => void }) {
  const [fields, setFields] = useState({ firstName: "", lastName: "", phone: "", email: "", message: "", channel: "krishna_whatsapp", ventureSlug: "", plotInterest: "", consent: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof typeof fields, value: string | boolean) => setFields((current) => ({ ...current, [key]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(null);
    try {
      const response = await fetch("/api/beta/enquiries/manual", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields) });
      const data = await response.json() as { reference?: string; error?: string };
      if (!response.ok || !data.reference) throw new Error(data.error || "The manual lead could not be recorded.");
      onCreated(data.reference);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The manual lead could not be recorded."); setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-label="Add lead manually">
      <form data-testid="manual-lead-form" onSubmit={submit} className="max-h-[94dvh] w-full max-w-[680px] overflow-y-auto rounded-t-2xl bg-paper p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gold">Genuine conversation</p><h2 className="mt-1 font-display text-[24px] font-semibold text-ink">Add a lead manually</h2><p className="mt-1 text-[12px] text-ink-soft">Record a real WhatsApp or phone conversation so it can be followed up with the web leads.</p></div><button type="button" aria-label="Close manual lead form" onClick={onClose} className="rounded-lg border border-line p-2"><X size={16} /></button></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Input label="First name" required><input data-testid="manual-first-name" required maxLength={80} value={fields.firstName} onChange={(e) => set("firstName", e.target.value)} className={inputClass} /></Input>
          <Input label="Last name" required><input data-testid="manual-last-name" required maxLength={80} value={fields.lastName} onChange={(e) => set("lastName", e.target.value)} className={inputClass} /></Input>
          <Input label="Phone number" required><input data-testid="manual-phone" required maxLength={24} value={fields.phone} onChange={(e) => set("phone", e.target.value)} className={inputClass} placeholder="+91 98765 43210" /></Input>
          <Input label="Email (optional)"><input type="email" maxLength={160} value={fields.email} onChange={(e) => set("email", e.target.value)} className={inputClass} /></Input>
          <Input label="Lead source" required><select data-testid="manual-channel" value={fields.channel} onChange={(e) => set("channel", e.target.value)} className={inputClass}><option value="krishna_whatsapp">WhatsApp conversation</option><option value="phone">Phone conversation</option></select></Input>
          <Input label="Layout (optional)"><select data-testid="manual-venture" value={fields.ventureSlug} onChange={(e) => set("ventureSlug", e.target.value)} className={inputClass}><option value="">General / not sure</option>{ventures.map((venture) => <option key={venture.slug} value={venture.slug}>{venture.name}</option>)}</select></Input>
          <Input label="Plot / unit interest (optional)" wide><input data-testid="manual-plot-interest" maxLength={100} value={fields.plotInterest} onChange={(e) => set("plotInterest", e.target.value)} className={inputClass} placeholder="e.g. Plot 12 or Corner plot" /></Input>
          <Input label="Conversation / requirement" required wide><textarea data-testid="manual-message" required maxLength={4000} rows={4} value={fields.message} onChange={(e) => set("message", e.target.value)} className={inputClass} placeholder="What did the person ask about, and what should happen next?" /></Input>
        </div>
        <label className="mt-4 flex items-start gap-2.5 rounded-lg border border-line p-3 text-[12px] leading-relaxed text-ink-soft"><input data-testid="manual-consent" type="checkbox" required checked={fields.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-0.5 h-4 w-4 accent-forest" /><span>This person gave permission for Krishna Estates to contact them about their property enquiry.</span></label>
        {error && <p role="alert" className="mt-3 rounded-lg bg-clay/5 p-3 text-[12px] text-clay">{error}</p>}
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-lg border border-line px-4 py-2.5 text-[12px]">Cancel</button><button data-testid="save-manual-lead" type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-[12px] font-semibold text-paper disabled:opacity-60">{busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add to Leads</button></div>
      </form>
    </div>
  );
}

function Stat({ label, value, detail, icon }: { label: string; value: number; detail: string; icon: React.ReactNode }) {
  return <div className="rounded-xl border border-line bg-paper-2/35 p-4"><div className="flex items-center justify-between text-forest"><span className="font-display text-[25px] font-semibold leading-none text-ink">{value}</span>{icon}</div><p className="mt-2 text-[12px] font-semibold text-ink">{label}</p><p className="mt-0.5 text-[10.5px] text-ink-faint">{detail}</p></div>;
}
function Loading() { return <div className="flex items-center justify-center gap-2 p-14 text-[12px] text-ink-soft"><Loader2 size={16} className="animate-spin" /> Loading private leads…</div>; }
function Input({ label, required, wide, children }: { label: string; required?: boolean; wide?: boolean; children: React.ReactNode }) { return <label className={`block text-[11.5px] font-medium text-ink-soft ${wide ? "sm:col-span-2" : ""}`}><span>{label}{required && <span className="text-clay"> *</span>}</span><span className="mt-1.5 block">{children}</span></label>; }
function ChannelIcon({ channel }: { channel: Lead["channel"] }) { return channel === "web" ? <ClipboardList size={16} /> : channel === "phone" ? <Phone size={16} /> : <MessageCircle size={16} />; }
function channelLabel(channel: Lead["channel"]) { return channel === "web" ? "Web form" : channel === "phone" ? "Phone" : "WhatsApp"; }
function StatusBadge({ status }: { status: string }) { const label = statuses.find(([value]) => value === status)?.[1] ?? status; return <span className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${status === "new" ? "bg-gold-soft text-[#76591d]" : status === "converted" ? "bg-available/10 text-available" : status === "spam" ? "bg-clay/10 text-clay" : "bg-paper-2 text-ink-soft"}`}>{label}</span>; }
function formatDate(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date); }
const inputClass = "w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[13px] font-normal text-ink outline-none focus:border-forest";
