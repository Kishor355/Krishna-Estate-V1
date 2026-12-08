"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Wordmark } from "./Logo";
import { ContactDialog } from "./ContactOptions";

const NAV = [
  { label: "All layouts", href: "/ventures" },
  { label: "How it works", href: "/#how" },
  { label: "For owners", href: "/#owners" },
  { label: "Admin console", href: "/admin" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-4 py-3 sm:px-6">
        <Link href="/" aria-label="Krishna Estates — home">
          <Wordmark />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-md px-3 py-2 text-[13px] font-medium text-ink-soft transition-colors hover:bg-paper-2 hover:text-forest"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ContactDialog
            label="Talk to Krishna"
            testId="header-contact-open"
            context={{ message: "Hi Krishna, I'd like to know more about your layouts." }}
            className="group hidden items-center gap-1.5 rounded-md bg-forest px-3.5 py-2 text-[13px] font-medium text-paper transition-colors hover:bg-forest-2 sm:flex"
          />
          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded-md border border-line p-2 text-ink-soft md:hidden"
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-fade border-t border-line/70 bg-paper px-4 pb-4 pt-2 md:hidden">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className="block rounded-md px-2 py-2.5 text-[14px] font-medium text-ink-soft hover:bg-paper-2"
            >
              {n.label}
            </Link>
          ))}
          <ContactDialog
            label="Talk to Krishna"
            testId="mobile-header-contact-open"
            context={{ message: "Hi Krishna, I'd like to know more about your layouts." }}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md bg-forest px-3 py-2.5 text-[13px] font-medium text-paper"
          />
        </div>
      )}
    </header>
  );
}
