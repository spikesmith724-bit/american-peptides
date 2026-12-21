// Admin: approve or deny people who paid the one-time unlock
import { $, $$, esc, icon, ico, toast } from "../util.js";
import { auth, listProfiles, setStatus, refreshPending, signOut, saveCashtag, normalizeCashtag, CASHTAG_HELP, listPromoCodes, addPromoCode, setPromoActive } from "../auth.js";
import { batched } from "../features/batch.js";
import { priceLabel, CASHTAG } from "../config.js";

const is26 = (p) => /26th Member/i.test(p.payment_note || "");
const TABS = [["pending", "Pending"], ["approved", "Approved"], ["denied", "Denied"]];
export function render(el, _p, query) {
  if (!auth.get().admin) { location.hash = "#/"; return; }
  let tab = TABS.some(t => t[0] === query.tab) ? query.tab : "pending", q = "", rows = [], alive = true;
  el.innerHTML = '<div class="page-head"><div><div class="eyebrow">Admin</div><h1 class="h2" style="margin-top:8px">Member <span class="glow-text">approvals</span></h1><p class="sub">Match each Cash App payment (' + esc(priceLabel()) + ' to ' + esc(CASHTAG) + ') by the sender\'s $cashtag and the account email in the note, then approve.</p></div><button class="btn sm" id="aRef">' + icon("clock") + ' Refresh</button></div>'
    + '<div class="tabs" role="tablist">' + TABS.map(([id, l]) => '<button role="tab" data-t="' + id + '" class="' + (id === tab ? "on" : "") + '">' + l + (id === "pending" ? ' <span class="badge" id="aBadge"' + (auth.get().pending ? "" : " hidden") + '>' + auth.get().pending + '</span>' : '') + '</button>').join("") + '</div>'
    + '<input class="in" id="aQ" placeholder="Search email, name, $cashtag or note…" style="margin-bottom:12px"><div class="muted small" id="aCount" style="margin-bottom:8px"></div><div class="list" id="aList"></div>'
    + '<section class="card promo-admin" id="aPromo" style="margin-top:22px"><h3 class="h3">Promo codes</h3><p class="muted small">A promo code unlocks the app without the Cash App payment. Turn a code off to stop it working.</p><div id="aPromoList" class="list"><div class="empty">Loading…</div></div>'
    + '<form id="aPromoForm" class="promo-add" novalidate><div><label class="f" for="aPromoCode">New code</label><input class="in" id="aPromoCode" autocomplete="off" autocapitalize="characters" maxlength="32" placeholder="e.g. FRIENDS"></div><div><label class="f" for="aPromoMax">Max uses (optional)</label><input class="in" id="aPromoMax" type="number" inputmode="numeric" min="1" placeholder="Unlimited"></div><button class="btn primary" type="submit">' + icon("check") + ' Add code</button></form><div class="gate-msg" id="aPromoMsg" role="status"></div></section>';
  const drawPromos = async () => {
    const box = $("#aPromoList", el); if (!box) return;
    try {
      const codes = await listPromoCodes();
      box.innerHTML = codes.length ? codes.map(c => '<div class="item promo-code-row"><div class="grow"><div class="t promo-code">' + esc(c.code) + '</div><div class="s">' + c.uses + ' used · ' + (c.max_uses == null ? 'unlimited' : 'max ' + c.max_uses) + (c.note ? ' · ' + esc(c.note) : '') + '</div></div>'
        + '<label class="toggle"><input type="checkbox" data-promo="' + esc(c.code) + '"' + (c.active ? ' checked' : '') + ' aria-label="' + esc(c.code) + ' active"><span>' + (c.active ? 'On' : 'Off') + '</span></label></div>').join("") : '<div class="empty">No promo codes yet.</div>';
    } catch (e) { box.innerHTML = '<div class="empty">Couldn\'t load promo codes: ' + esc(e.message) + '</div>'; }
  };
  $("#aPromoList", el).onchange = async (e) => { const t = e.target.closest("[data-promo]"); if (!t) return; t.disabled = true;
    try { await setPromoActive(t.dataset.promo, t.checked); toast(t.dataset.promo + (t.checked ? " is on" : " is off")); } catch (x) { toast("Failed: " + x.message); }
    drawPromos(); };
  $("#aPromoForm", el).onsubmit = async (e) => { e.preventDefault(); const m = $("#aPromoMsg", el);
    try { const c = await addPromoCode($("#aPromoCode", el).value, $("#aPromoMax", el).value.trim()); m.textContent = "Added " + c + "."; m.className = "gate-msg ok"; $("#aPromoCode", el).value = ""; $("#aPromoMax", el).value = ""; drawPromos(); }
    catch (x) { m.textContent = x.message; m.className = "gate-msg bad"; } };
  drawPromos();
  const when = (d) => d ? new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
  const row = (p) => '<div class="item admin-row" style="align-items:flex-start">' + ico(tab === "approved" ? "check" : tab === "denied" ? "x" : "clock", tab === "pending") + '<div class="grow"><div class="t">' + esc(p.name || "No name given") + '</div>'
    + (is26(p) ? '<div class="free26 admin-free26">🎉 26th Member — FREE</div>' : '')
    + '<div class="s" style="word-break:break-all">' + esc(p.email) + '</div>'
    + '<div class="cashtag-chip' + (p.cashtag ? '' : ' missing') + '"><span>Cash App</span><b>' + (p.cashtag ? esc(p.cashtag) : 'No $cashtag yet') + '</b></div>'
    + '<div class="s">Signed up ' + when(p.created_at) + (p.approved_at ? ' · approved ' + when(p.approved_at) : '') + '</div>'
    + '<div class="s pay-note">' + (p.payment_note ? 'Payment note: <b>' + esc(p.payment_note) + '</b>' : '<span class="muted">No payment note yet</span>') + '</div>'
    + '<div class="row" style="margin-top:10px">' + (tab === "pending" ? '<button class="btn sm primary" data-a="approved" data-id="' + p.id + '">' + icon("check") + ' Approve</button><button class="btn sm redbtn" data-a="denied" data-id="' + p.id + '">' + icon("x") + ' Deny</button>'
      : tab === "approved" ? '<button class="btn sm ghost" data-a="pending" data-id="' + p.id + '">Undo approve</button><button class="btn sm ghost" data-a="denied" data-id="' + p.id + '">Deny</button>'
      : '<button class="btn sm ghost" data-a="pending" data-id="' + p.id + '">Undo deny</button><button class="btn sm primary" data-a="approved" data-id="' + p.id + '">Approve</button>') + '</div></div></div>';
  const draw = () => { const f = rows.filter(p => !q || (p.email + " " + (p.name || "") + " " + (p.cashtag || "") + " " + (p.payment_note || "")).toLowerCase().includes(q));
    $("#aCount", el).textContent = f.length + " " + TABS.find(t => t[0] === tab)[1].toLowerCase();
    batched($("#aList", el), f, row, { empty: '<div class="empty">' + (tab === "pending" ? "No one is waiting. New sign-ups show up here." : "Nobody here yet.") + '</div>' }); };
  const load = async () => { $("#aList", el).innerHTML = '<div class="empty">Loading…</div>'; try { rows = await listProfiles(tab); if (alive) draw(); } catch (e) { $("#aList", el).innerHTML = '<div class="empty">Couldn\'t load: ' + esc(e.message) + '</div>'; } refreshPending(); };
  $$(".tabs button", el).forEach(b => b.onclick = () => { tab = b.dataset.t; $$(".tabs button", el).forEach(x => x.classList.toggle("on", x === b)); load(); });
  $("#aQ", el).oninput = (e) => { q = e.target.value.toLowerCase(); draw(); };
  $("#aRef", el).onclick = load;
  $("#aList", el).onclick = async (e) => { const b = e.target.closest("[data-a]"); if (!b) return; b.disabled = true;
    const p = rows.find(r => r.id === b.dataset.id), to = b.dataset.a;
    try { await setStatus(p.id, to); rows = rows.filter(r => r.id !== p.id); draw(); toast((to === "approved" ? "Approved " : to === "denied" ? "Denied " : "Moved back to pending: ") + p.email); }
    catch (x) { b.disabled = false; toast("Failed: " + x.message); } };
  const onPend = (ev) => { const bd = $("#aBadge", el); if (bd) { bd.textContent = ev.detail; bd.hidden = !ev.detail; } };
  document.addEventListener("ap-pending", onPend);
  load();
  return () => { alive = false; document.removeEventListener("ap-pending", onPend); };
}

export function account(el) {
  const s = auth.get();
  if (!s.user) { location.hash = "#/"; return; }
  el.innerHTML = '<div class="page-head"><div><div class="eyebrow">Account</div><h1 class="h2" style="margin-top:8px">' + esc((s.profile && s.profile.name) || "Your account") + '</h1><p class="sub">' + esc(s.user.email) + '</p></div></div>'
    + '<div class="grid g2" style="align-items:start"><div class="card"><div class="card-title">' + ico("shield") + '<div><h3 class="h3">Access</h3><div class="muted small">' + (s.profile && s.profile.status === "approved" ? "Unlocked · one-time payment received" : esc((s.profile && s.profile.status) || "unknown")) + (s.offline ? " · offline" : "") + '</div></div></div>'
    + (s.admin ? '<a class="btn primary block" href="#/admin">' + icon("gear") + ' Admin approvals' + (s.pending ? ' <span class="badge">' + s.pending + '</span>' : '') + '</a>' : '')
    + '<a class="btn block" href="#/settings" style="margin-top:10px">' + icon("gear") + ' Settings & backup</a>'
    + (s.profile && !s.admin ? '<div class="cashtag-acct" id="acTag"></div>' : '')
    + '<button class="btn ghost block" id="acOut" style="margin-top:10px">Sign out</button></div>'
    + '<div class="card"><h3 class="h3">Your data</h3><p class="muted small">Your vials, doses, reminders and check-ins stay on this device. Your account only controls access. Use Settings to back up.</p></div></div>';
  $("#acOut", el).onclick = async () => { await signOut(); location.hash = "#/"; };
  if ($("#acTag", el)) drawAcctTag($("#acTag", el), false);
}

// Account page: show / add / change the member's own Cash App $cashtag (approved members are never locked out)
function drawAcctTag(box, editing) {
  const cur = (auth.get().profile || {}).cashtag || "";
  if (!editing && cur) {
    box.innerHTML = '<div class="f" style="margin-top:14px">Cash App $cashtag</div><div class="cashtag-chip"><span>Cash App</span><b>' + esc(cur) + '</b></div><button class="btn sm ghost" id="acTagEdit" style="margin-top:8px">Change</button>';
    $("#acTagEdit", box).onclick = () => drawAcctTag(box, true);
    return;
  }
  box.innerHTML = (cur ? '' : '<div class="cashtag-ask"><b>Add your Cash App $cashtag</b><div class="muted small">Add the $cashtag you paid from so your account is linked to your payment.</div></div>')
    + '<label class="f" for="acTagIn">Cash App $cashtag</label><input class="in" id="acTagIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="$YourCashtag" value="' + esc(cur) + '">'
    + '<div class="row" style="margin-top:8px"><button class="btn sm primary" id="acTagSave">' + icon("check") + ' Save</button>' + (cur ? '<button class="btn sm ghost" id="acTagCancel">Cancel</button>' : '') + '</div>'
    + '<div class="gate-msg" id="acTagMsg" role="alert"></div>';
  $("#acTagSave", box).onclick = async (e) => { const v = $("#acTagIn", box).value, m = $("#acTagMsg", box);
    if (!normalizeCashtag(v)) { m.textContent = v.trim() ? "That doesn't look like a Cash App $cashtag. " + CASHTAG_HELP : CASHTAG_HELP; m.className = "gate-msg bad"; return; }
    e.currentTarget.disabled = true;
    try { await saveCashtag(v, true); toast("Cash App $cashtag saved ✔"); drawAcctTag(box, false); } catch (x) { m.textContent = x.message; m.className = "gate-msg bad"; e.currentTarget.disabled = false; } };
  const c = $("#acTagCancel", box); if (c) c.onclick = () => drawAcctTag(box, false);
}
