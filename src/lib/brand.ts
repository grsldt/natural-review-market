export const SITE_NAME = "ONIKAZE";
export const SITE_TAGLINE = "1:1 premium streetwear, shipped worldwide from our warehouse in China";
export const WHATSAPP = "+819045618512";
export const WHATSAPP_DISPLAY = "+81 90-4561-8512";
export const TRACKING_URL = "https://neocartrige.com";

export function whatsappUrl(message = ""): string {
  const num = WHATSAPP.replace(/[^\d]/g, "");
  return message ? `https://wa.me/${num}?text=${encodeURIComponent(message)}` : `https://wa.me/${num}`;
}
