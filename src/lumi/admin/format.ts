// Small display helpers for the admin pages.

const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export const when = (value: string | Date) => formatter.format(new Date(value));

export const channelLabel = (channel: string) =>
  ({ whatsapp: "WhatsApp", form: "Contact form" })[channel] ?? "Website";

export const leadTypeLabel = (type: string) =>
  ({ lead: "Lead", demo: "Demo request", handoff: "Wants a person" })[type] ?? type;

// wa.me link for a Nigerian or international number, or undefined.
export function whatsappLink(phone: string | null | undefined): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/[^\d]/g, "").replace(/^0/, "234");
  return digits.length >= 8 ? `https://wa.me/${digits}` : undefined;
}

// Only allow redirects back into the admin area after signing in.
export const safeNext = (next: string | null) => (next && /^\/admin(\/|$|\?)/.test(next) ? next : "/admin");
