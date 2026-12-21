// Local-first storage for American Peptides, kept separately for each signed-in account (ap.v1.<uid>).
const LEGACY = "ap.v1";          // data saved before accounts were separated (claimed once, by the first account to open the app)
const CLAIM = "ap.v1.claimedBy"; // uid that took over the legacy data
const OWNER = "ap.v1.owner";     // uid whose data was last loaded on this device
const keyFor = (u) => LEGACY + "." + u;
const defaults = () => ({
  version: 1,
  vials: [],        // {id,name,mode:'mg'|'iu',amount,water,dose,doseUnit,remaining,created,blend?}
  water: [],        // {id,label,ml,remaining,opened}
  logs: [],         // {id,compound,amount,unit,at,site,notes,vialId}
  schedule: [],     // {id,date,time,compound,amount,unit,status}
  stacks: [],       // saved planner protocols
  inventory: [],    // sealed vials {id,code,name,strength,unit,count,note}
  reminders: [],    // {id,compound,amount,unit,days:[Mon..Sun],times:["08:00"],invId,enabled,source?,plannerItemId?}
  metrics: [],      // daily check-ins {id,date,weight,sleep,energy,mood,note}
  weights: [],      // weight & body log {id,date,lb,unit,bf,waist,waistUnit,note,source,ts}
  weightUnit: "lbs",
  activeStackId: null,
  planner: null,
  calc: null,
  settings: { reminderMin: 15, name: "" }
});
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { console.warn("save failed", e); } };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch {} };
function parse(raw) {
  if (!raw) return null;
  try { const o = JSON.parse(raw); return o && typeof o === "object" ? o : null; } catch { return null; }
}
function normalize(o) {
  const s = Object.assign(defaults(), o || {});
  delete s.orders; delete s.orderDraft; // features that no longer exist (Order Builder)
  for (const k of ["vials", "water", "logs", "schedule", "stacks", "inventory", "reminders", "metrics", "weights"]) if (!Array.isArray(s[k])) s[k] = [];
  if (!s.settings || typeof s.settings !== "object") s.settings = defaults().settings;
  return s;
}
// Start empty: nothing is shown until the signed-in account is known (see useUser)
let state = defaults();
let user = null, bound = false;
const subs = new Set();
const notify = () => subs.forEach(f => f(state));

// Move legacy ap.v1 data into this account once. Only the account that was last signed in on this device
// (or, if unknown, the first account to open it) claims it, so another member never inherits it.
function claimLegacy(u) {
  const raw = lsGet(LEGACY);
  if (raw == null || lsGet(CLAIM)) return null;
  let last = lsGet(OWNER);
  if (!last) { try { const c = JSON.parse(lsGet("ap.access") || "null"); last = c && c.uid; } catch {} }
  if (last && last !== u) return null;
  if (lsGet(keyFor(u)) == null) lsSet(keyFor(u), raw);
  lsSet(CLAIM, u);
  lsDel(LEGACY);
  return parse(lsGet(keyFor(u)));
}

export const store = {
  get: () => state,
  user: () => user,
  // Switch to an account's own data (uid), or to a clean empty guest state (null) on sign-out
  useUser(u) {
    u = u || null;
    if (bound && u === user) return false;
    bound = true; user = u;
    if (!u) { state = defaults(); notify(); return true; }
    let data = parse(lsGet(keyFor(u)));
    if (!data) data = claimLegacy(u);
    state = normalize(data);
    lsSet(OWNER, u);
    try { localStorage.setItem(keyFor(u), JSON.stringify(state)); } catch {}
    notify();
    return true;
  },
  set(patch) { Object.assign(state, typeof patch === "function" ? patch(state) : patch); this.save(); },
  save() { if (user) lsSet(keyFor(user), JSON.stringify(state)); subs.forEach(f => f(state)); },
  sub(f) { subs.add(f); return () => subs.delete(f); },
  export() { return JSON.stringify({ app: "American Peptides", exported: new Date().toISOString(), data: state }, null, 2); },
  import(text) {
    const obj = JSON.parse(text);
    const data = obj && obj.data ? obj.data : obj;
    if (!data || typeof data !== "object" || !Array.isArray(data.vials ?? [])) throw new Error("Not an American Peptides backup");
    state = normalize(data); this.save();
  },
  clear() { state = defaults(); this.save(); }
};
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
