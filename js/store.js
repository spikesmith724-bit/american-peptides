// Local-first storage for American Peptides
const KEY = "ap.v1";
const defaults = () => ({
  version: 1,
  vials: [],        // {id,name,mode:'mg'|'iu',amount,water,dose,doseUnit,remaining,created,blend?}
  water: [],        // {id,label,ml,remaining,opened}
  logs: [],         // {id,compound,amount,unit,at,site,notes,vialId}
  schedule: [],     // {id,date,time,compound,amount,unit,status}
  stacks: [],       // saved planner protocols
  inventory: [],    // sealed vials {id,code,name,strength,unit,count,note,seeded}
  reminders: [],    // {id,compound,amount,unit,days:[Mon..Sun],times:["08:00"],invId,enabled}
  metrics: [],      // daily check-ins {id,date,weight,sleep,energy,mood,note}
  activeStackId: null,
  planner: null,
  calc: null,
  settings: { reminderMin: 15, name: "Spike" }
});
let state;
try { state = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || "{}")); }
catch { state = defaults(); }
// Remove saved data from features that no longer exist (Order Builder)
if (state && (state.orders !== undefined || state.orderDraft !== undefined)) { delete state.orders; delete state.orderDraft; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
const subs = new Set();
export const store = {
  get: () => state,
  set(patch) { Object.assign(state, typeof patch === "function" ? patch(state) : patch); this.save(); },
  save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn("save failed", e); } subs.forEach(f => f(state)); },
  sub(f) { subs.add(f); return () => subs.delete(f); },
  export() { return JSON.stringify({ app: "American Peptides", exported: new Date().toISOString(), data: state }, null, 2); },
  import(text) {
    const obj = JSON.parse(text);
    const data = obj && obj.data ? obj.data : obj;
    if (!data || typeof data !== "object" || !Array.isArray(data.vials ?? [])) throw new Error("Not an American Peptides backup");
    state = Object.assign(defaults(), data); this.save();
  },
  clear() { state = defaults(); this.save(); }
};
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
