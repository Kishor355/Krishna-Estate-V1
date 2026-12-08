"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight, BadgeCheck, Check, Clock, Compass, FileText, Lock,
  Ruler, ShieldCheck, Sparkles, TriangleAlert, X,
} from "lucide-react";
import { STATUS_META } from "@/lib/status";
import { availableActions, canSee, type Field, type ProjectedPlot } from "@/lib/disclosure";
import { ContactOptions } from "./ContactOptions";
import type { Role, Venture } from "@/lib/types";

const FIELD_LABEL: Partial<Record<Field, string>> = {
  price_band: "Indicative price band",
  exact_price: "Final asking price",
  dims: "Plot dimensions",
  facing: "Facing direction",
  features: "Site notes & advantages",
  ownership_verified: "Ownership verification",
  held_since: "How long it has been held",
  transfer_count: "Transfer history",
  owner_first_initial: "Owner initials",
  owner_full_name: "Owner identity",
  owner_phone: "Owner contact",
  registry_no: "Registry / document ref",
  sale_history: "Sale history",
  listed_on: "Date listed",
};

const ROLE_LABEL: Record<Role, string> = {
  guest: "Guest",
  paid: "Paid member",
  subadmin: "Sub-admin",
  admin: "Admin",
};

export function PlotDrawer({
  plot, venture, role, onClose, onEdit,
}: {
  plot: ProjectedPlot | null;
  venture: Venture;
  role: Role;
  onClose: () => void;
  onEdit?: () => void;
}) {
  const [requested, setRequested] = useState(false);
  const [showOwner, setShowOwner] = useState(false);

  useEffect(() => {
    setRequested(false);
    setShowOwner(false);
  }, [plot?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!plot) return null;

  const meta = STATUS_META[plot.status];
  const acts = availableActions(role, plot.status);
  const noun = plot.unitKind === "flat" ? "Unit" : "Plot";
  const stale = plot.updatedDaysAgo > 21;

  const hidden = (Object.keys(FIELD_LABEL) as Field[])
    .filter((f) => !canSee(role, plot.status, f))
    .map((f) => FIELD_LABEL[f]!)
    .slice(0, 4);

  return (
    <div className="fixed inset-0 z-50">
      <button
        aria-label="Close details"
        onClick={onClose}
        className="animate-fade absolute inset-0 h-full w-full cursor-default bg-ink/30 backdrop-blur-[2px]"
      />

      <aside
        className="sheet-in absolute inset-x-0 bottom-0 flex max-h-[90vh] flex-col overflow-hidden rounded-t-2xl border border-line bg-paper shadow-2xl md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[452px] md:rounded-none md:rounded-l-xl"
        role="dialog"
        aria-modal="true"
        aria-label={`${noun} ${plot.label} details`}
      >
        {/* header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 pb-4 pt-5">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.08em]"
                style={{ background: `${meta.color}1f`, color: meta.color }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                {meta.label}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                {ROLE_LABEL[role]} view
              </span>
            </div>
            <h2 className="mt-2 font-display text-[26px] font-semibold leading-none tracking-tight text-ink">
              {noun} {plot.label}
            </h2>
            <p className="mt-1.5 text-[12.5px] text-ink-soft">
              {venture.name} · {venture.location}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md border border-line p-1.5 text-ink-soft hover:bg-paper-2"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* body */}
        <div className="no-scrollbar flex-1 overflow-y-auto px-5 py-4">
          <p className="rounded-md border border-line-soft bg-paper-2/60 px-3 py-2 text-[12px] leading-relaxed text-ink-soft">
            {meta.hint}
          </p>

          {/* specs */}
          <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3">
            <Spec
              icon={<Ruler size={13} />}
              label="Area"
              value={plot.areaSqft ? `${plot.areaSqft.toLocaleString("en-IN")} sqft` : null}
              price={<span className="font-mono text-[10px] text-[#a8813f]">Paid</span>}
            />
            <Spec
              icon={<Ruler size={13} />}
              label="Dimensions"
              value={plot.dims ?? null}
              price={<span className="font-mono text-[10px] text-[#a8813f]">Paid</span>}
            />
            <Spec
              icon={<Compass size={13} />}
              label="Facing"
              value={plot.facing ?? null}
              price={<span className="font-mono text-[10px] text-[#a8813f]">Paid</span>}
            />
            <Spec
              icon={<FileText size={13} />}
              label={plot.unitKind === "flat" ? "Unit type" : "Approval"}
              value={
                plot.unitKind === "flat"
                  ? `${venture.floors ? `Floor ${plot.floor}` : "—"}`
                  : "PMRDA · LP 4471"
              }
            />
          </dl>

          {/* highlights */}
          <section className="mt-5">
            <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
              <Sparkles size={11} /> Site notes
            </h3>
            {plot.features.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {plot.features.map((f) => (
                  <li key={f} className="flex gap-2 text-[13px] leading-snug text-ink-soft">
                    <Check size={13} className="mt-0.5 shrink-0 text-available" />
                    {f}
                  </li>
                ))}
              </ul>
            ) : (
              <LockedNote text="Site notes and plot-level advantages are part of the paid member view." />
            )}
          </section>

          {/* price */}
          <section className="mt-5">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
              Pricing
            </h3>
            <div className="mt-2 rounded-lg border border-line-soft bg-paper-2/50 px-3.5 py-3">
              {plot.priceBand ? (
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] text-ink-soft">Indicative band</span>
                  <span className="font-mono text-[15px] font-semibold text-forest">{plot.priceBand}</span>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-ink-soft">Price</span>
                  <span className="flex items-center gap-1 text-[12px] text-ink-faint">
                    <Lock size={11} /> Not disclosed
                  </span>
                </div>
              )}
              {plot.exactPrice && (
                <div className="mt-1.5 flex items-baseline justify-between gap-3 border-t border-line-soft pt-1.5">
                  <span className="text-[13px] text-ink-soft">Owner's ask</span>
                  <span className="font-mono text-[13px] font-semibold text-ink">{plot.exactPrice}</span>
                </div>
              )}
            </div>
          </section>

          {/* ownership */}
          <section className="mt-5">
            <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
              <ShieldCheck size={11} /> Ownership
            </h3>

            {plot.owner && role === "admin" ? (
              <div className="mt-2 rounded-lg border border-forest/20 bg-forest-3/50 px-3.5 py-3">
                {!showOwner ? (
                  <button
                    onClick={() => setShowOwner(true)}
                    className="flex w-full items-center justify-between text-left"
                  >
                    <span className="text-[12.5px] text-forest">
                      Owner file available — admin only
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-forest">
                      Reveal <ArrowRight size={12} />
                    </span>
                  </button>
                ) : (
                  <div className="space-y-1.5">
                    <Row k="Owner" v={plot.owner.name ?? "—"} mono={false} />
                    <Row k="Contact" v={plot.owner.phone ?? "—"} />
                    {plot.owner.registry && <Row k="Registry" v={plot.owner.registry} />}
                    {plot.owner.acquiredOn && <Row k="Held since" v={plot.owner.acquiredOn} />}
                    <Row k="Transfers" v={String(plot.owner.transfers ?? 0)} />
                    <Row k="Consent on file" v={plot.owner.consentOnFile ? "Yes · 12 Jun 2024" : "No"} />
                    <p className="pt-1 text-[10.5px] leading-snug text-ink-faint">
                      Every reveal is written to the audit log with your user id and timestamp.
                    </p>
                  </div>
                )}
              </div>
            ) : plot.owner?.name ? (
              // sub-admin: initials only, never contact
              <div className="mt-2 rounded-lg border border-line-soft bg-paper-2/50 px-3.5 py-3">
                <Row k="Owner (masked)" v={plot.owner.name} />
                {plot.owner.registry && <Row k="Registry" v={plot.owner.registry} />}
                <p className="mt-1.5 text-[11px] leading-snug text-ink-faint">
                  Contact details are admin-only. Edits you make still queue for approval.
                </p>
              </div>
            ) : plot.owner?.verified ? (
              // paid member: verification signals, no identity
              <div className="mt-2 rounded-lg border border-available/25 bg-available/[0.07] px-3.5 py-3">
                <div className="flex items-center gap-1.5">
                  <BadgeCheck size={13} className="text-available" />
                  <span className="text-[12px] font-semibold text-available">
                    Ownership verified by Krishna
                  </span>
                </div>
                {plot.owner.heldSince && (
                  <div className="mt-1.5">
                    <Row k="Held since" v={plot.owner.heldSince} />
                  </div>
                )}
                <div className="mt-1">
                  <Row
                    k="Transfers on record"
                    v={plot.owner.transfers === 0 ? "None — first sale" : String(plot.owner.transfers ?? 0)}
                  />
                </div>
                <p className="mt-1.5 border-t border-available/15 pt-1.5 text-[11px] leading-snug text-ink-soft">
                  The seller's identity and number stay with Krishna — ask him and he will
                  verify it for you in person.
                </p>
              </div>
            ) : (
              <div className="mt-2 rounded-lg border border-dashed border-line bg-paper-2/30 px-3.5 py-3">
                <p className="text-[12px] leading-relaxed text-ink-soft">
                  Owner details are outside your plan. Anyone can ask Krishna to broker an
                  introduction without ever seeing the owner&apos;s file.
                </p>
              </div>
            )}
          </section>

          {/* locked / upgrade */}
          {hidden.length > 0 && role !== "admin" && (
            <section className="mt-5 rounded-lg border border-gold/30 bg-gold-soft/40 px-3.5 py-3">
              <div className="flex items-center gap-1.5">
                <Lock size={12} className="text-gold" />
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7d5f22]">
                  Not in your view
                </h3>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-snug text-[#6b5526]">
                {hidden.join(" · ")}
              </p>
              {role === "guest" && (
                <button className="mt-2.5 inline-flex items-center gap-1 rounded-md bg-forest px-2.5 py-1.5 text-[11.5px] font-medium text-paper hover:bg-forest-2">
                  Compare member plans <ArrowRight size={11} />
                </button>
              )}
            </section>
          )}

          {/* freshness */}
          <div className="mt-4 flex items-center gap-1.5 text-[11px]">
            {stale ? (
              <>
                <TriangleAlert size={12} className="text-progress" />
                <span className="text-progress">
                  Last verified {plot.updatedDaysAgo} days ago — confirm before travelling
                </span>
              </>
            ) : (
              <>
                <Clock size={12} className="text-ink-faint" />
                <span className="text-ink-faint">
                  Last verified {plot.updatedDaysAgo} {plot.updatedDaysAgo === 1 ? "day" : "days"} ago
                  {plot.listedOn ? ` · listed ${plot.listedOn}` : ""}
                </span>
              </>
            )}
          </div>
        </div>

        {/* actions */}
        <div className="border-t border-line bg-paper px-5 py-3.5">
          {acts.enquireToKrishna && (
            <div>
              <p className="mb-2 text-center font-mono text-[9.5px] font-semibold uppercase tracking-[0.13em] text-ink-faint">Enquire with Krishna</p>
              <ContactOptions
                context={{
                  ventureSlug: venture.slug,
                  ventureName: venture.name,
                  plotId: plot.id,
                  plotLabel: `${noun} ${plot.label}`,
                }}
                variant="compact"
              />
            </div>
          )}

          {acts.requestInfo && (
            <button
              onClick={() => setRequested(true)}
              disabled={requested}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-forest px-4 py-3 text-[13.5px] font-semibold text-paper transition-colors hover:bg-forest-2 disabled:opacity-60"
            >
              {requested ? <Check size={15} /> : <BadgeCheck size={15} />}
              {requested ? "Request sent to Krishna · REQ-1042" : "Request ownership information"}
            </button>
          )}

          {acts.upgradePrompt && !acts.requestInfo && (
            <button className="flex w-full items-center justify-center gap-2 rounded-lg border border-gold/50 bg-gold-soft px-4 py-3 text-[13.5px] font-semibold text-[#6b5526] transition-colors hover:bg-gold-soft/70">
              <Lock size={14} />
              Unlock ownership information
            </button>
          )}

          {acts.viewOwnership && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onEdit}
                className="flex-1 rounded-lg border border-line px-3 py-2.5 text-[12.5px] font-medium text-ink-soft hover:bg-paper-2"
              >
                Edit record
              </button>
              <button className="flex-1 rounded-lg bg-forest px-3 py-2.5 text-[12.5px] font-semibold text-paper hover:bg-forest-2">
                Log a call outcome
              </button>
            </div>
          )}

          <p className="mt-2 text-center text-[10.5px] leading-snug text-ink-faint">
            Status shown is indicative and verified by Krishna's team, not a legal record.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Spec({
  icon, label, value, price,
}: {
  icon: React.ReactNode; label: string; value: string | null; price?: React.ReactNode;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-faint">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 flex items-center gap-1.5">
        {value ? (
          <span className="font-mono text-[13px] font-medium text-ink">{value}</span>
        ) : (
          <>
            <span className="font-mono text-[13px] text-ink-faint">•••</span>
            {price}
          </>
        )}
      </dd>
    </div>
  );
}

function Row({ k, v, mono = true }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[11.5px] text-ink-soft">{k}</span>
      <span className={`${mono ? "font-mono" : ""} text-[12px] font-medium text-ink`}>{v}</span>
    </div>
  );
}

function LockedNote({ text }: { text: string }) {
  return (
    <div className="mt-2 flex items-start gap-2 rounded-md border border-dashed border-line px-3 py-2.5">
      <Lock size={12} className="mt-0.5 shrink-0 text-ink-faint" />
      <p className="text-[12px] leading-snug text-ink-soft">{text}</p>
    </div>
  );
}
