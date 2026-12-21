// Supabase auth + access status (pending / approved / denied). Approved status is cached so the app opens offline.
import { AuthClient } from "@supabase/auth-js";
import { PostgrestClient } from "@supabase/postgrest-js";
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

// Slim client: only auth + REST (keeps the bundle small)
const authClient = new AuthClient({ url: SUPABASE_URL + "/auth/v1", headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY }, storageKey: "ap.sb", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" });
async function db() {
  const { data } = await authClient.getSession(); const tok = data.session ? data.session.access_token : SUPABASE_KEY;
  return new PostgrestClient(SUPABASE_URL + "/rest/v1", { headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + tok } });
}
export const sb = { auth: authClient };
const CK = "ap.access";
const st = { ready: false, user: null, profile: null, admin: false, recovery: false, offline: false, pending: 0 };
const subs = new Set();
const emit = () => subs.forEach(f => { try { f(st); } catch (e) { console.error(e); } });
const cacheGet = () => { try { return JSON.parse(localStorage.getItem(CK) || "null"); } catch { return null; } };
const cacheSave = () => { try { if (st.user && st.profile) localStorage.setItem(CK, JSON.stringify({ uid: st.user.id, email: st.user.email, status: st.profile.status, name: st.profile.name, admin: st.admin, payment_note: st.profile.payment_note || null, at: Date.now() })); } catch {} };
const cacheClear = () => { try { localStorage.removeItem(CK); } catch {} };

export const auth = {
  get: () => st,
  sub(f) { subs.add(f); return () => subs.delete(f); },
  unlocked: () => !!(st.profile && st.profile.status === "approved") && !st.recovery,
  key: () => [st.user ? st.user.id : "", st.profile ? st.profile.status : "", st.admin, st.recovery].join("|"),
};
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
async function online() {
  if (navigator.onLine === false) return false;
  try { const r = await withTimeout(fetch(SUPABASE_URL + "/auth/v1/health", { headers: { apikey: SUPABASE_KEY } }), 3000); return r.ok || r.status < 500; } catch { return false; }
}
async function loadProfile() {
  const { data, error } = await (await db()).from("profiles").select("*").eq("id", st.user.id).maybeSingle();
  if (error) throw error;
  st.profile = data || null;
  try { const { data: adm } = await (await db()).rpc("is_admin"); st.admin = !!adm; } catch { st.admin = false; }
  st.offline = false;
  cacheSave();
  if (st.admin) refreshPending();
}
function useCache(c) { st.user = { id: c.uid, email: c.email }; st.profile = { id: c.uid, email: c.email, status: c.status, name: c.name, payment_note: c.payment_note || null, free26: !!c.free26 }; st.admin = !!c.admin; st.offline = true; }

export async function initAuth() {
  const c = cacheGet();
  const isRecovery = /type=recovery/.test(location.hash);
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === "PASSWORD_RECOVERY") { st.recovery = true; st.user = session ? session.user : st.user; emit(); }
    else if (ev === "SIGNED_OUT") { st.user = null; st.profile = null; st.admin = false; st.recovery = false; cacheClear(); emit(); }
  });
  let session = null;
  try { session = (await withTimeout(sb.auth.getSession(), 8000)).data.session; } catch { session = null; }
  if (/access_token=|error_description=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#/");
  if (isRecovery && session) st.recovery = true;
  if (session && c && c.uid === session.user.id) {
    // Known user: open instantly from the cached status, then re-check with the server in the background
    useCache(c); st.user = session.user; st.offline = false;
    loadProfile().then(() => emit()).catch(() => { st.offline = true; });
  } else if (session) {
    st.user = session.user;
    try { await withTimeout(loadProfile(), 8000); }
    catch (e) { console.warn("profile", e); }
  } else if (c && c.status === "approved" && !(await online())) {
    useCache(c); // offline and previously approved: open the app
  } else if (c && !(await online())) {
    useCache(c);
  }
  st.ready = true; emit();
  // keep status fresh
  document.addEventListener("visibilitychange", () => { if (!document.hidden && st.user && !st.offline) refreshStatus(true); });
  addEventListener("online", () => { if (st.user) refreshStatus(true); });
  setInterval(() => { if (st.user && !document.hidden && (st.admin || (st.profile && st.profile.status === "pending"))) refreshStatus(true); }, 60000);
}
export async function refreshStatus(quiet) {
  const { data } = await sb.auth.getSession(); const s = data.session;
  if (!s) { if (!quiet) throw new Error("Please sign in again."); return; }
  st.user = s.user; const before = auth.key();
  await loadProfile();
  if (!quiet || auth.key() !== before) emit();
}
export async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  st.user = data.user; st.recovery = false; await loadProfile(); emit();
}
// Cash App $cashtag: trim, add a leading $ if missing, then 1-20 letters, numbers, - or _
export function normalizeCashtag(v) {
  const x = String(v || "").trim().replace(/^\$+/, "").trim();
  return /^[A-Za-z0-9_-]{1,20}$/.test(x) ? "$" + x : null;
}
export const CASHTAG_HELP = "Enter your Cash App $cashtag: 1 to 20 letters, numbers, - or _ (for example $YourName).";
export async function signUp(name, email, password, cashtag) {
  const tag = normalizeCashtag(cashtag);
  const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim(), cashtag: tag || "" }, emailRedirectTo: location.origin + location.pathname } });
  if (error) throw error;
  if (!data.session) return { confirm: true };
  st.user = data.user; await loadProfile();
  if (tag && st.profile && st.profile.cashtag !== tag) { try { await saveCashtag(tag, true); } catch (e) { console.warn("cashtag", e); } }
  emit(); return { confirm: false };
}
export async function saveCashtag(cashtag, quiet) {
  const tag = normalizeCashtag(cashtag);
  if (!tag) throw new Error(CASHTAG_HELP);
  const { error } = await (await db()).from("profiles").update({ cashtag: tag }).eq("id", st.user.id);
  if (error) throw error;
  st.profile = { ...st.profile, cashtag: tag };
  if (!quiet) emit();
  return tag;
}
export async function sendReset(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + location.pathname });
  if (error) throw error;
}
export async function setNewPassword(password) {
  const { data, error } = await sb.auth.updateUser({ password });
  if (error) throw error;
  st.recovery = false; st.user = data.user; await loadProfile(); emit();
}
export async function signOut() { try { await sb.auth.signOut(); } catch {} st.user = null; st.profile = null; st.admin = false; st.recovery = false; cacheClear(); emit(); }
export async function savePaymentNote(note) {
  const { error } = await (await db()).from("profiles").update({ payment_note: note }).eq("id", st.user.id);
  if (error) throw error;
  st.profile = { ...st.profile, payment_note: note }; cacheSave();
}
/* ---------- promo codes ---------- */
export async function redeemPromo(code) {
  const { data, error } = await (await db()).rpc("redeem_promo", { p_code: String(code || "") });
  if (error) throw error;
  return data || { ok: false, error: "That code isn't valid." };
}
/* ---------- admin ---------- */
export async function listPromoCodes() {
  const { data, error } = await (await db()).from("promo_codes").select("*").order("created_at", { ascending: true });
  if (error) throw error; return data || [];
}
export async function addPromoCode(code, maxUses) {
  const c = String(code || "").trim().toUpperCase();
  if (!/^[A-Z0-9_-]{2,32}$/.test(c)) throw new Error("Use 2 to 32 letters, numbers, - or _ for the code.");
  const row = { code: c };
  if (maxUses) { const n = parseInt(maxUses, 10); if (!(n > 0)) throw new Error("Max uses must be a whole number above 0, or blank for unlimited."); row.max_uses = n; }
  const { error } = await (await db()).from("promo_codes").insert(row);
  if (error) throw /duplicate|unique/i.test(error.message) ? new Error("That code already exists.") : error;
  return c;
}
export async function setPromoActive(code, active) {
  const { error } = await (await db()).from("promo_codes").update({ active }).eq("code", code);
  if (error) throw error;
}

export async function listProfiles(status) {
  const { data, error } = await (await db()).from("profiles").select("*").eq("status", status).order("created_at", { ascending: status === "pending" });
  if (error) throw error; return data || [];
}
export async function setStatus(id, status) {
  const { error } = await (await db()).rpc("set_status", { target: id, new_status: status });
  if (error) throw error; refreshPending();
}
export async function refreshPending() {
  if (!st.admin) return 0;
  const { count, error } = await (await db()).from("profiles").select("id", { count: "exact", head: true }).eq("status", "pending");
  if (!error && count !== st.pending) { st.pending = count || 0; document.dispatchEvent(new CustomEvent("ap-pending", { detail: st.pending })); }
  return st.pending;
}
