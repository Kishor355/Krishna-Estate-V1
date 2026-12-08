import Link from "next/link";
import { Wordmark } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper-2/60">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-[34ch] text-[12px] leading-relaxed text-ink-soft">
            Layouts, availability and site notes for plotted developments and apartments
            in and around Pune. Every deal is brokered by Krishna.
          </p>
        </div>

        <FooterCol
          title="Ventures"
          links={[
            { label: "Sai Nagar — Phase II", href: "/ventures/sai-nagar-phase-2" },
            { label: "Shreeji Heights", href: "/ventures/shreeji-heights" },
          ]}
        />
        <FooterCol
          title="Company"
          links={[
            { label: "How it works", href: "/#how" },
            { label: "For property owners", href: "/#owners" },
            { label: "Admin console", href: "/admin" },
          ]}
        />
        <FooterCol
          title="Trust"
          links={[
            { label: "Privacy & disclosure", href: "/#disclosure" },
            { label: "Data consent policy", href: "/#disclosure" },
            { label: "Report outdated info", href: "/#disclosure" },
          ]}
        />
      </div>

      <div className="border-t border-line/70">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-4 text-[11px] text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Krishna Estates. Prototype build — data is illustrative.</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.12em]">
            Plot status is indicative · verify before payment
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div>
      <h3 className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
        {title}
      </h3>
      <ul className="mt-2.5 space-y-1.5">
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className="text-[12px] text-ink-soft hover:text-forest">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
