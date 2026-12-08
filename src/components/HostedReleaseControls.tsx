"use client";

import { Check, Eye, Globe2, Loader2, RotateCcw, Send, ShieldCheck } from "lucide-react";
import { useRole } from "./RoleContext";
import { useHostedRelease } from "@/lib/hostedClient";
import { HOSTED_BETA } from "@/lib/hostedConfig";

/** The same Admin page exposes the real release gate in hosted mode. */
export function HostedReleaseControls({ slug }: { slug: string }) {
  const { role, ready: roleReady } = useRole();
  const { release, ready, busy, message, run } = useHostedRelease(slug, role, roleReady);
  if (!HOSTED_BETA || role !== "admin") return null;
  const state = release?.releaseState ?? "loading";
  const action = (name: "submit" | "approve" | "reject" | "publish") => { void run(name); };

  return (
    <section data-testid="hosted-release-controls" className="mt-4 rounded-xl border border-forest/20 bg-forest-3/25 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-forest"><ShieldCheck size={12} /> Shared release workflow</p>
          <p className="mt-1 max-w-[65ch] text-[11.5px] leading-relaxed text-ink-soft">
            Draft saves are shared with authorized Admin sessions but are not public. Submit, review, approve and publish in that order. Published snapshots cannot be edited.
          </p>
        </div>
        <span className="rounded-full border border-forest/20 bg-paper px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-forest">
          {ready ? `v${release?.releaseVersion ?? "—"} · ${state.replace("_", " ")}` : "Checking release…"}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {state === "draft" && <button type="button" data-testid="release-submit" disabled={busy} onClick={() => action("submit")} className={buttonClass}><Send size={13} /> Send for review</button>}
        {state === "in_review" && <>
          <button type="button" data-testid="release-approve" disabled={busy} onClick={() => action("approve")} className={buttonClass}><Check size={13} /> Approve review</button>
          <button type="button" data-testid="release-reject" disabled={busy} onClick={() => action("reject")} className={secondaryClass}><RotateCcw size={13} /> Reject</button>
        </>}
        {state === "approved" && <>
          <button type="button" data-testid="release-publish" disabled={busy} onClick={() => action("publish")} className={buttonClass}><Globe2 size={13} /> Publish reviewed release</button>
          <button type="button" data-testid="release-reject" disabled={busy} onClick={() => action("reject")} className={secondaryClass}><RotateCcw size={13} /> Reject</button>
        </>}
        {state === "published" && <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-forest"><Eye size={13} /> This is the current public release. Save a new draft to make changes.</span>}
        {state === "rejected" && <span className="text-[12px] text-ink-soft">Rejected releases stay in history. Save a plot or detail to start the next working copy.</span>}
        {busy && <span className="inline-flex items-center gap-1 text-[11px] text-ink-soft"><Loader2 size={12} className="animate-spin" /> Updating release…</span>}
      </div>
      {message && <p className="mt-2 rounded border border-forest/15 bg-paper/70 px-2.5 py-2 text-[11px] leading-relaxed text-ink-soft" role="status">{message}</p>}
    </section>
  );
}

const buttonClass = "inline-flex items-center gap-1.5 rounded bg-forest px-3 py-2 text-[11.5px] font-semibold text-paper hover:bg-forest-2 disabled:cursor-wait disabled:opacity-60";
const secondaryClass = "inline-flex items-center gap-1.5 rounded border border-line bg-paper px-3 py-2 text-[11.5px] font-medium text-ink-soft hover:bg-paper-2 disabled:cursor-wait disabled:opacity-60";
