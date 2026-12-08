import Link from "next/link";
import {
  ArrowRight, BadgeCheck, Bell, Check, CircleDashed, FileSignature,
  Handshake, Lock, MapPin, Minus, ScanLine, ShieldCheck, Users,
} from "lucide-react";
import { Hero } from "@/components/Hero";
import { VentureGrid } from "@/components/VentureGrid";
import { ContactOptions, KrishnaWhatsAppLink } from "@/components/ContactOptions";

export default function HomePage() {
  return (
    <>
      <Hero />

      {/* ---------------- ventures ---------------- */}
      <section id="ventures" className="border-t border-line bg-paper-2/30">
        <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
          <SectionHead
            eyebrow="Live ventures"
            title="Layouts you can actually read"
            sub="Explore featured layouts through interactive Plans, immersive 3D and original source documents. Every published experience is reviewed by Krishna’s team."
          />

          <VentureGrid />
        </div>
      </section>

      {/* ---------------- how ---------------- */}
      <section id="how" className="border-t border-line">
        <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
          <SectionHead
            eyebrow="How it works"
            title="Three steps, one point of contact"
            sub="No accounts to create, no owner phone numbers in your call log, no calling five brokers for the same plot."
          />

          <div className="mt-7 grid gap-4 md:grid-cols-3">
            <Step
              n="01"
              icon={<ScanLine size={16} />}
              title="Read the layout, not the brochure"
              body="Krishna Estates transforms each supplied layout into an interactive Plan and 3D experience. Select any available plot or unit to explore its dimensions, facing, status and practical site notes."
            />
            <Step
              n="02"
              icon={<Bell size={16} />}
              title="Ask without being sold to"
              body="Guests see availability and price bands. Paid members see the full sheet and can request ownership context on a sold plot. Either way the request lands with Krishna, not with ten brokers."
            />
            <Step
              n="03"
              icon={<Handshake size={16} />}
              title="Krishna closes the deal"
              body="Site visit, negotiation, token, agreement, registration. One number from the first enquiry to the registry — and the owner's details stay protected throughout."
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-forest/15 bg-forest-3/40 px-4 py-3">
            <ShieldCheck size={15} className="shrink-0 text-forest" />
            <p className="text-[12.5px] leading-snug text-forest/90">
              <strong className="font-semibold">Why the owner is always hidden:</strong> it
              protects their privacy, and it means the buyer and the seller never have to
              trust each other blind. Krishna carries the deal — and earns the brokerage
              for it.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- owners ---------------- */}
      <section id="owners" className="border-t border-line bg-paper-2/40">
        <div className="mx-auto grid max-w-[1240px] gap-9 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <SectionHead
              eyebrow="For property owners"
              title="Your plot, visible to serious buyers only"
              sub="Krishna already holds your layout. Listing it on the platform means buyers arrive already knowing the plot — instead of walking your land without a budget."
            />
            <div className="mt-5 flex flex-wrap gap-2">
              <KrishnaWhatsAppLink
                message="Hi Krishna, I want to list my property."
                className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-[13px] font-semibold text-paper hover:bg-forest-2"
              >
                List with Krishna <ArrowRight size={13} />
              </KrishnaWhatsAppLink>
              <Link
                href="#disclosure"
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-paper px-4 py-2.5 text-[13px] font-medium text-ink-soft hover:bg-paper-2"
              >
                How your data is handled
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <OwnerCard
              icon={<Lock size={15} />}
              title="Contact details never published"
              body="Your name and number are never rendered on the public site — not even for paid members. Enquiries come to Krishna."
            />
            <OwnerCard
              icon={<FileSignature size={15} />}
              title="Written consent, revocable"
              body="We record consent and purpose before listing. Say the word and the plot comes down."
            />
            <OwnerCard
              icon={<Users size={15} />}
              title="You approve what is said"
              body="Every note about the plot — access, frontage, encumbrance — is reviewed by Krishna’s team and shared with you before it goes live."
            />
            <OwnerCard
              icon={<BadgeCheck size={15} />}
              title="Weekly re-verification"
              body="Status is refreshed with you, so a sold plot never sits marked available and wastes everyone's time."
            />
          </div>
        </div>
      </section>

      {/* ---------------- disclosure ---------------- */}
      <section id="disclosure" className="border-t border-line">
        <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
          <SectionHead
            eyebrow="Privacy by design"
            title="What each role can see"
            sub="Not a marketing promise — this is enforced field by field on the server. Anything a role is not entitled to is omitted from that role’s response."
          />

          <div className="mt-6 overflow-hidden rounded-xl border border-line">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-paper-2/70">
                    <th className="px-4 py-3 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
                      Role
                    </th>
                    {["Availability & status", "Dimensions & site notes", "Pricing", "Owner identity", "Owner contact"].map((h) => (
                      <th key={h} className="px-3 py-3 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <TierRow role="Guest" note="No signup" cells={["full", "limited", "band", "none", "none"]} />
                  <TierRow role="Paid member" note="Subscription" cells={["full", "full", "full", "verified", "none"]} highlight />
                  <TierRow role="Sub-admin" note="Per venture" cells={["full", "full", "full", "partial", "none"]} />
                  <TierRow role="Admin" note="Krishna" cells={["full", "full", "full", "full", "full"]} />
                </tbody>
              </table>
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-faint">
            “By status” means dimensions, facing and notes are limited by the plot’s state. Paid members never receive an owner’s name, initials or contact; verification is a separate signal.
          </p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <p className="flex items-start gap-2 rounded-lg border border-line bg-paper px-3 py-2.5 text-[11.5px] leading-snug text-ink-soft">
              <Lock size={12} className="mt-0.5 shrink-0 text-clay" />
              <span>
                <strong className="font-semibold text-ink">Owner contact is never sold.</strong>{" "}
                No tier, at no price — not even the owner's name. Paid members get
                verification, not identity.
              </span>
            </p>
            <p className="flex items-start gap-2 rounded-lg border border-line bg-paper px-3 py-2.5 text-[11.5px] leading-snug text-ink-soft">
              <FileSignature size={12} className="mt-0.5 shrink-0 text-gold" />
              <span>
                <strong className="font-semibold text-ink">Consent before listing.</strong>{" "}
                Owner data is stored under a recorded purpose and removed on request, per
                India's DPDP Act, 2023.
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- cta ---------------- */}
      <section id="contact" className="border-t border-line bg-forest text-paper">
        <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
          <div className="max-w-[650px]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-soft">Contact Krishna</p>
            <h2 className="mt-2 font-display text-[28px] font-semibold leading-tight sm:text-[32px]">
              Looking for a plot or flat?
            </h2>
            <p className="mt-1.5 max-w-[58ch] text-[13px] leading-relaxed text-paper/70">
              Tell Krishna your budget, preferred location and property requirement. Choose the contact option that works best for you.
            </p>
          </div>
          <div className="mt-6">
            <ContactOptions context={{ message: "Hi Krishna, I'm looking for a plot. Please help me with my requirements." }} variant="cards" />
          </div>
          <p className="mt-3 text-[10.5px] leading-relaxed text-paper/55">Form enquiries are recorded privately for follow-up. WhatsApp conversations and calls can be added to the same inbox by Krishna.</p>
        </div>
      </section>
    </>
  );
}

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub: string }) {
  return (
    <div className="max-w-[62ch]">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
        {eyebrow}
      </p>
      <h2 className="mt-2 font-display text-[30px] font-semibold leading-[1.08] tracking-tight text-ink sm:text-[34px]">
        {title}
      </h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">{sub}</p>
    </div>
  );
}

function Step({
  n, icon, title, body,
}: {
  n: string; icon: React.ReactNode; title: string; body: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-paper p-4">
      <div className="flex items-center justify-between">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-forest-3 text-forest">
          {icon}
        </span>
        <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-ink-faint">{n}</span>
      </div>
      <h3 className="mt-3 font-display text-[17px] font-semibold leading-snug text-ink">{title}</h3>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">{body}</p>
    </div>
  );
}

function OwnerCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-lg border border-line bg-paper p-3.5">
      <span className="text-gold">{icon}</span>
      <h3 className="mt-2 font-display text-[14.5px] font-semibold leading-snug text-ink">{title}</h3>
      <p className="mt-1 text-[11.5px] leading-relaxed text-ink-soft">{body}</p>
    </div>
  );
}

type Cell = "full" | "band" | "limited" | "partial" | "verified" | "none";

function TierRow({
  role, note, cells, highlight,
}: {
  role: string; note: string; cells: Cell[]; highlight?: boolean;
}) {
  return (
    <tr className={`border-b border-line-soft last:border-0 ${highlight ? "bg-gold-soft/25" : "bg-paper"}`}>
      <td className="px-4 py-3">
        <div className="text-[12.5px] font-semibold text-ink">{role}</div>
        <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-faint">{note}</div>
      </td>
      {cells.map((c, i) => (
        <td key={i} className="px-3 py-3">
          <CellMark kind={c} />
        </td>
      ))}
    </tr>
  );
}

function CellMark({ kind }: { kind: Cell }) {
  if (kind === "full")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-available">
        <Check size={13} /> Full
      </span>
    );
  if (kind === "limited")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-progress">
        <CircleDashed size={13} /> By status
      </span>
    );
  if (kind === "band")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-progress">
        <CircleDashed size={13} /> Band only
      </span>
    );
  if (kind === "verified")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-available">
        <ShieldCheck size={13} /> None · verification
      </span>
    );
  if (kind === "partial")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-progress">
        <CircleDashed size={13} /> Initials on open
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-ink-faint">
      <Minus size={13} /> None
    </span>
  );
}
