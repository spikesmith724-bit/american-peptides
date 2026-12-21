// Founding price countdown: $5 until Feb 1, 2027, then $20. Calendar days in local time.
export const PRICE_CHANGE = [2027, 1, 1]; // Feb 1, 2027 (month is 0-based)
export const FOUNDING_PRICE = "$5";
export const LATER_PRICE = "$20";
export function daysUntilPriceChange(now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const end = Date.UTC(PRICE_CHANGE[0], PRICE_CHANGE[1], PRICE_CHANGE[2]);
  return Math.round((end - today) / 86400000);
}
const days = (n) => n + (n === 1 ? " day" : " days") + " left";
// Public calculator banner
export function bannerPriceText(now) {
  const n = daysUntilPriceChange(now);
  return n > 0 ? FOUNDING_PRICE + " full access · " + days(n) + " — goes to " + LATER_PRICE + " on Feb 1" : LATER_PRICE + " full access";
}
// Gate / payment screens
export function gatePriceText(now) {
  const n = daysUntilPriceChange(now);
  return n > 0 ? FOUNDING_PRICE + " Founding Price · " + days(n) + " before it goes to " + LATER_PRICE + " on Feb 1" : LATER_PRICE + " full access";
}
export const priceCountdownHTML = (cls = "") => '<div class="price-countdown ' + cls + '" data-countdown><span class="pc-dot" aria-hidden="true"></span>' + gatePriceText() + "</div>";
export const FREE_MEMBER_TEXT = "🎉 26th member gets in FREE — no code needed";
