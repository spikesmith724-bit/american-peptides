// ============================================================
//  American Peptides · app settings  (edit this file)
// ============================================================
// One-time unlock fee, paid by Cash App. Spike approves each person by hand in #/admin.
export const APP_PRICE = 5;               // one-time price in dollars ($5). Cash App link + QR update from this.
export const CASHTAG = "$spikesmith724";   // Spike's Cash App $cashtag
export const CASHTAG_NAME = "Spike Smith"; // name shown on Cash App

// Supabase (project "american-peptides"). The publishable key is safe to ship in the app.
export const SUPABASE_URL = "https://jvwunqrtlppnnazjnuof.supabase.co";
export const SUPABASE_KEY = "sb_publishable_k5wDmiuhdE-T8kbouLvP7w_5dYxSIIs";

// Helpers
export const priceLabel = () => "$" + Number(APP_PRICE).toFixed(2).replace(/\.00$/, "");
export const cashUrl = () => "https://cash.app/" + CASHTAG + "/" + Number(APP_PRICE).toFixed(2).replace(/\.00$/, "");
