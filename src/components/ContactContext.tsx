"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_CONTACT_SETTINGS, normalizePublicPhone, type ContactSettings } from "@/lib/contact";
import { HOSTED_BETA } from "@/lib/hostedConfig";

type ContactContextValue = {
  settings: ContactSettings;
  ready: boolean;
  hosted: boolean;
  saveSettings: (next: ContactSettings) => Promise<ContactSettings>;
};

const ContactCtx = createContext<ContactContextValue | null>(null);
const LOCAL_KEY = "kp.public-contact-settings";

export function ContactProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<ContactSettings>(DEFAULT_CONTACT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    if (!HOSTED_BETA) {
      try {
        const stored = window.localStorage.getItem(LOCAL_KEY);
        if (stored) {
          const value = JSON.parse(stored) as ContactSettings;
          const callingNumber = normalizePublicPhone(value.callingNumber);
          const whatsappNumber = normalizePublicPhone(value.whatsappNumber);
          if (callingNumber && whatsappNumber) setSettings({ callingNumber, whatsappNumber });
        }
      } catch { /* A damaged local prototype value falls back to the default. */ }
      setReady(true);
      return () => { active = false; };
    }
    fetch("/api/beta/contact-settings", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Contact settings are unavailable.");
        return await response.json() as ContactSettings;
      })
      .then((value) => {
        if (!active) return;
        const callingNumber = normalizePublicPhone(value.callingNumber);
        const whatsappNumber = normalizePublicPhone(value.whatsappNumber);
        if (callingNumber && whatsappNumber) setSettings({ callingNumber, whatsappNumber, updatedAt: value.updatedAt ?? null });
      })
      .catch(() => { /* Public links retain the confirmed initial fallback. */ })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  const saveSettings = useCallback(async (next: ContactSettings) => {
    const callingNumber = normalizePublicPhone(next.callingNumber);
    const whatsappNumber = normalizePublicPhone(next.whatsappNumber);
    if (!callingNumber || !whatsappNumber) throw new Error("Enter valid calling and WhatsApp numbers, including the country code.");
    if (HOSTED_BETA) {
      const response = await fetch("/api/beta/contact-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callingNumber, whatsappNumber }),
      });
      const data = await response.json() as ContactSettings & { error?: string };
      if (!response.ok) throw new Error(data.error || "The contact settings could not be saved.");
      const saved = { callingNumber, whatsappNumber, updatedAt: data.updatedAt ?? new Date().toISOString() };
      setSettings(saved);
      return saved;
    }
    const saved = { callingNumber, whatsappNumber, updatedAt: null };
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(saved));
    setSettings(saved);
    return saved;
  }, []);

  const value = useMemo(() => ({ settings, ready, hosted: HOSTED_BETA, saveSettings }), [settings, ready, saveSettings]);
  return <ContactCtx.Provider value={value}>{children}</ContactCtx.Provider>;
}

export function useContactSettings() {
  const value = useContext(ContactCtx);
  if (!value) throw new Error("useContactSettings must be used inside ContactProvider.");
  return value;
}
