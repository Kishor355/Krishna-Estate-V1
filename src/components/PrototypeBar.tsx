"use client";

import Link from "next/link";
import { PencilRuler } from "lucide-react";
import { useRole } from "./RoleContext";
import type { Role } from "@/lib/types";

const OPTIONS: { id: Role; label: string; hint: string }[] = [
  { id: "guest", label: "Guest", hint: "Public visitor" },
  { id: "paid", label: "Paid user", hint: "Subscriber" },
  { id: "admin", label: "Admin", hint: "Krishna" },
];

export function PrototypeBar() {
  const { role, setRole } = useRole();
  return (
    <div className="relative z-50 bg-forest text-paper">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="rounded-sm bg-gold/25 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-gold-soft">UI demo</span>
          <p className="text-[11px] leading-tight text-paper/60">Local role preview only; no accounts or backend are connected.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {role === "admin" && <Link href="/ventures/demo-sheet?edit=overlay" className="inline-flex items-center gap-1.5 rounded-md bg-gold px-2.5 py-1.5 text-[11px] font-semibold text-forest shadow-sm transition-colors hover:bg-gold-soft"><PencilRuler size={13} /> Draw overlay</Link>}
          <div className="flex rounded-md border border-paper/20 bg-paper/[0.06] p-0.5" role="group" aria-label="Preview as role">
            {OPTIONS.map((o) => {
              const active = role === o.id;
              const lit = active || (role === "subadmin" && o.id === "admin");
              return <button key={o.id} onClick={() => setRole(o.id)} aria-pressed={active} className={["rounded-[4px] px-2.5 py-1 text-[11px] font-medium transition-colors", lit ? "bg-paper text-forest shadow-sm" : "text-paper/70 hover:bg-paper/10 hover:text-paper"].join(" ")}>{o.label}</button>;
            })}
          </div>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-paper/40 md:inline">{role === "subadmin" ? "Sub-admin" : OPTIONS.find((o) => o.id === role)?.hint}</span>
        </div>
      </div>
    </div>
  );
}
