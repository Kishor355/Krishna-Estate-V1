"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, ClipboardList, MessageCircle, Phone, X } from "lucide-react";
import { enquiryMessage, formatPhoneDisplay, telephoneHref, whatsappHref, type EnquiryContext } from "@/lib/contact";
import { useContactSettings } from "./ContactContext";
import { EnquiryFormDialog } from "./EnquiryForm";

type Variant = "compact" | "cards" | "list";

export function ContactOptions({
  context = {},
  variant = "compact",
  onFormOpen,
}: {
  context?: EnquiryContext;
  variant?: Variant;
  onFormOpen?: () => void;
}) {
  const { settings } = useContactSettings();
  const [formOpen, setFormOpen] = useState(false);
  const message = enquiryMessage(context);
  const openForm = () => { onFormOpen?.(); setFormOpen(true); };

  return (
    <>
      <div className={variant === "cards" ? "grid gap-3 sm:grid-cols-3" : variant === "list" ? "grid gap-2.5" : "grid grid-cols-3 gap-2"} data-testid={`contact-options-${variant}`}>
        <a
          href={whatsappHref(settings.whatsappNumber, message)}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="contact-whatsapp"
          className={choiceClass(variant)}
          aria-label={`WhatsApp Krishna at ${formatPhoneDisplay(settings.whatsappNumber)}`}
        >
          <MessageCircle size={variant === "compact" ? 16 : 19} className="shrink-0 text-forest" />
          <span className="min-w-0">
            <span className={titleClass(variant)}>WhatsApp</span>
            {variant !== "compact" && <span className={descriptionClass(variant)}>Continue in WhatsApp{context.plotLabel ? " with the plot reference" : ""}.</span>}
          </span>
          {variant === "list" && <ArrowUpRight size={14} className="ml-auto shrink-0 text-ink-faint" />}
        </a>

        <button type="button" onClick={openForm} data-testid="contact-form-open" className={choiceClass(variant)}>
          <ClipboardList size={variant === "compact" ? 16 : 19} className="shrink-0" />
          <span className="min-w-0 text-left">
            <span className={titleClass(variant)}>{variant === "compact" ? "Form" : "Enquiry form"}</span>
            {variant !== "compact" && <span className={descriptionClass(variant)}>Leave your details. No login needed.</span>}
          </span>
          {variant === "list" && <ArrowUpRight size={14} className="ml-auto shrink-0 text-ink-faint" />}
        </button>

        <a
          href={telephoneHref(settings.callingNumber)}
          data-testid="contact-call"
          className={choiceClass(variant)}
          aria-label={`Call Krishna at ${formatPhoneDisplay(settings.callingNumber)}`}
        >
          <Phone size={variant === "compact" ? 16 : 19} className="shrink-0" />
          <span className="min-w-0">
            <span className={titleClass(variant)}>{variant === "compact" ? "Call" : "Direct call"}</span>
            {variant !== "compact" && <span className={descriptionClass(variant)}>{formatPhoneDisplay(settings.callingNumber)}</span>}
          </span>
          {variant === "list" && <ArrowUpRight size={14} className="ml-auto shrink-0 text-ink-faint" />}
        </a>
      </div>
      {formOpen && <EnquiryFormDialog context={context} onClose={() => setFormOpen(false)} />}
    </>
  );
}

export function ContactDialog({
  context,
  label,
  className,
  testId,
}: {
  context?: EnquiryContext;
  label: string;
  className: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      <button type="button" data-testid={testId} onClick={() => setOpen(true)} className={className}>{label}<ArrowUpRight size={14} /></button>
      {(open || formOpen) && createPortal(
        <>
          {open && (
            <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/55 p-3 backdrop-blur-sm sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="contact-options-title" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
              <div data-testid="contact-dialog" className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl bg-paper shadow-2xl sm:max-h-[calc(100dvh-2.5rem)]">
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-paper p-4 pb-3.5 sm:gap-4 sm:px-6 sm:pb-4 sm:pt-5">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">One point of contact</p>
                    <h2 id="contact-options-title" className="mt-1.5 font-display text-[22px] font-semibold text-ink sm:text-[25px]">Talk to Krishna your way.</h2>
                    <p className="mt-1 text-[12.5px] text-ink-soft">Choose WhatsApp, leave an enquiry, or call directly.</p>
                  </div>
                  <button type="button" data-testid="contact-dialog-close" aria-label="Close contact options" onClick={() => setOpen(false)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line text-ink-soft hover:bg-paper-2"><X size={17} /></button>
                </div>
                <div data-testid="contact-dialog-body" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                  <ContactOptions context={context} variant="list" onFormOpen={() => { setOpen(false); setFormOpen(true); }} />
                  <p className="mt-4 text-center text-[10.5px] leading-relaxed text-ink-faint">Only form submissions enter the Leads inbox automatically. Krishna can record genuine calls and WhatsApp conversations manually.</p>
                </div>
              </div>
            </div>
          )}
          {formOpen && <EnquiryFormDialog context={context} onClose={() => setFormOpen(false)} />}
        </>,
        document.body,
      )}
    </>
  );
}

export function KrishnaWhatsAppLink({ message, className, children, testId }: { message: string; className: string; children: React.ReactNode; testId?: string }) {
  const { settings } = useContactSettings();
  return <a data-testid={testId} href={whatsappHref(settings.whatsappNumber, message)} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
}

function choiceClass(variant: Variant) {
  if (variant === "compact") {
    return "flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-line bg-paper px-2 py-2 text-[11.5px] font-semibold text-ink-soft transition-colors hover:bg-paper-2";
  }
  if (variant === "cards") {
    return "flex min-h-[112px] items-start gap-3 rounded-xl border border-line bg-paper p-4 text-ink transition-all hover:-translate-y-0.5 hover:border-forest/30";
  }
  return "flex items-center gap-3 rounded-xl border border-line bg-paper p-3.5 text-ink transition-colors hover:bg-paper-2";
}

function titleClass(variant: Variant) {
  return variant === "compact" ? "block" : "block text-[13.5px] font-semibold";
}
function descriptionClass(variant: Variant) {
  return variant === "cards" ? "mt-1 block text-[11px] leading-relaxed opacity-75" : "mt-0.5 block text-[11px] leading-relaxed opacity-75";
}
