export type ContactSettings = {
  callingNumber: string;
  whatsappNumber: string;
  updatedAt?: string | null;
};

export type EnquiryContext = {
  ventureSlug?: string;
  ventureName?: string;
  plotId?: string;
  plotLabel?: string;
  message?: string;
};

/** Krishna's initial public business contacts; Admin can replace either one. */
export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  callingNumber: "+917020664909",
  whatsappNumber: "+917020664909",
};

/** Normalize an Indian mobile by default, or validate an international E.164 value. */
export function normalizePublicPhone(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const compact = trimmed.replace(/[\s().-]/g, "");
  let normalized = compact;
  if (!compact.startsWith("+")) {
    const digits = compact.replace(/\D/g, "");
    if (/^[6-9]\d{9}$/.test(digits)) normalized = `+91${digits}`;
    else if (/^91[6-9]\d{9}$/.test(digits)) normalized = `+${digits}`;
    else return null;
  }
  return /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : null;
}

export function formatPhoneDisplay(value: string) {
  const normalized = normalizePublicPhone(value) ?? value;
  const indian = normalized.match(/^\+91(\d{5})(\d{5})$/);
  return indian ? `+91 ${indian[1]} ${indian[2]}` : normalized;
}

export function telephoneHref(value: string) {
  return `tel:${normalizePublicPhone(value) ?? value}`;
}

export function whatsappHref(value: string, message: string) {
  const normalized = normalizePublicPhone(value) ?? value;
  return `https://wa.me/${normalized.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export function enquiryMessage(context: EnquiryContext = {}) {
  if (context.message?.trim()) return context.message.trim();
  if (context.ventureName && context.plotLabel) {
    const reference = `${context.ventureSlug ?? "layout"}/${context.plotId ?? context.plotLabel}`;
    return `Hi Krishna, I'd like to enquire about ${context.plotLabel} at ${context.ventureName}. Ref: ${reference}.`;
  }
  if (context.ventureName) {
    return `Hi Krishna, I'd like to know more about ${context.ventureName}.`;
  }
  return "Hi Krishna, I'd like to know more about your layouts.";
}
