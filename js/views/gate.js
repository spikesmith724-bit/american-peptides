// Sign in / sign up / locked (pending) / denied / set-new-password screens
import qrcode from "qrcode-generator";
import { $, esc, icon, toast } from "../util.js";
import { auth, signIn, signUp, sendReset, setNewPassword, signOut, savePaymentNote, refreshStatus } from "../auth.js";
import { APP_PRICE, CASHTAG, CASHTAG_NAME, priceLabel, cashUrl } from "../config.js";

export function qrSVG(text) {
  const q = qrcode(0, "M"); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }).replace("<svg ", '<svg class="qr" role="img" aria-label="QR code for Cash App payment" ');
}
const card = (inner) => '<div class="gate card">' + '<div class="gate-mark"><img src="icons/logo-mark.svg" alt="" width="44" height="44"></div>' + inner + '</div>';
const err = (e) => { const m = (e && e.message) || String(e); return /Invalid login/i.test(m) ? "That email and password don't match." : /already registered/i.test(m) ? "That email already has an account. Sign in instead." : /Password should be/i.test(m) ? "Use at least 8 characters for your password." : /rate limit/i.test(m) ? "Too many tries. Wait a few minutes and try again." : m; };

// Renders the right gate screen into el for the current auth state
export function mountGate(el, { compact = false } = {}) {
  const s = auth.get();
  if (!s.ready) { el.innerHTML = card('<p class="muted" style="text-align:center">Checking your account…</p>'); return; }
  if (s.recovery) return newPassword(el);
  if (!s.user) return authForm(el, "in", compact);
  const status = s.profile ? s.profile.status : null;
  if (status === "denied") return denied(el);
  if (status === "approved") { el.innerHTML = ""; return; }
  return locked(el);
}

function authForm(el, mode, compact) {
  const up = mode === "up", reset = mode === "reset";
  el.innerHTML = card(
    '<div class="eyebrow" style="text-align:center">Members only</div>'
    + '<h2 class="h2 gate-title">' + (reset ? 'Reset your <span class="glow-text">password</span>' : up ? 'Create your <span class="glow-text">account</span>' : 'Sign in to <span class="glow-text">unlock</span>') + '</h2>'
    + '<p class="muted gate-sub">' + (reset ? "Enter your account email and we'll send you a reset link." : 'The calculator, vial tracker, reminders and progress tools open after sign-in and a one-time ' + esc(priceLabel()) + ' unlock.') + '</p>'
    + (reset ? '' : '<div class="seg gate-seg"><button data-m="in" class="' + (!up ? "on" : "") + '">Sign in</button><button data-m="up" class="' + (up ? "on" : "") + '">Create account</button></div>')
    + '<form id="gForm" autocomplete="on" novalidate>'
    + (up ? '<label class="f" for="gName">Name</label><input class="in" id="gName" autocomplete="name" placeholder="Your name">' : '')
    + '<label class="f" for="gEmail">Email</label><input class="in" id="gEmail" type="email" autocomplete="email" inputmode="email" placeholder="you@email.com">'
    + (reset ? '' : '<label class="f" for="gPw">Password</label><input class="in" id="gPw" type="password" autocomplete="' + (up ? "new-password" : "current-password") + '" placeholder="' + (up ? "At least 8 characters" : "Password") + '">')
    + '<div class="gate-msg" id="gMsg" role="alert"></div>'
    + '<button class="btn primary block" id="gGo" type="submit" style="margin-top:14px">' + (reset ? "Send reset link" : up ? icon("check") + " Create account" : icon("arrow") + " Sign in") + '</button></form>'
    + '<div class="gate-links">' + (reset ? '<a href="javascript:void 0" data-m="in">Back to sign in</a>' : !up ? '<a href="javascript:void 0" data-m="reset">Forgot password?</a>' : '<span class="muted small">By creating an account you agree this app is for education and tracking only, not medical advice.</span>') + '</div>');
  el.querySelectorAll("[data-m]").forEach(b => b.onclick = (e) => { e.preventDefault(); authForm(el, b.dataset.m, compact); });
  const msg = (t, ok) => { const m = $("#gMsg", el); m.textContent = t; m.className = "gate-msg" + (ok ? " ok" : t ? " bad" : ""); };
  $("#gForm", el).onsubmit = async (e) => {
    e.preventDefault(); const btn = $("#gGo", el), email = $("#gEmail", el).value.trim(), pw = reset ? "" : $("#gPw", el).value;
    if (!/^\S+@\S+\.\S+$/.test(email)) return msg("Enter a valid email.");
    if (!reset && pw.length < (up ? 8 : 1)) return msg(up ? "Use at least 8 characters for your password." : "Enter your password.");
    btn.disabled = true; msg("");
    try {
      if (reset) { await sendReset(email); msg("If that email has an account, a reset link is on its way.", true); }
      else if (up) { const r = await signUp($("#gName", el).value, email, pw); if (r.confirm) msg("Check your email to confirm your account, then sign in.", true); }
      else await signIn(email, pw);
    } catch (x) { msg(err(x)); }
    btn.disabled = false;
  };
}

function locked(el) {
  const s = auth.get(), p = s.profile || {}, email = s.user.email, url = cashUrl();
  el.innerHTML = card(
    '<div class="lock-badge">' + icon("shield") + ' Account pending</div>'
    + '<h2 class="h2 gate-title">Unlock <span class="glow-text">American Peptides</span></h2>'
    + '<p class="muted gate-sub">One-time payment. No subscription. Once ' + esc(CASHTAG_NAME) + ' confirms it, your account unlocks for good.</p>'
    + '<div class="pay-box"><div class="pay-price">' + esc(priceLabel()) + '<small>one-time</small></div><div class="pay-tag">' + esc(CASHTAG) + '<span>' + esc(CASHTAG_NAME) + '</span></div></div>'
    + '<a class="btn primary block cash-btn" id="gPay" href="' + esc(url) + '" target="_blank" rel="noopener">' + icon("ext") + ' Pay with Cash App</a>'
    + '<div class="note-email">In the Cash App note, put your account email:<b>' + esc(email) + '</b></div>'
    + '<div class="qr-wrap"><div class="qr-box">' + qrSVG(url) + '</div><div class="muted small">On a computer? Scan with your phone camera to open Cash App.</div></div>'
    + '<label class="f" for="gNote">Payment sent</label><input class="in" id="gNote" maxlength="200" placeholder="Your Cash App name or the note you used" value="' + esc(p.payment_note || "") + '">'
    + '<button class="btn block" id="gSave" style="margin-top:10px">' + icon("check") + ' I sent it · save</button>'
    + '<div class="gate-msg" id="gMsg" role="status">' + (p.payment_note ? "Saved: we'll match your payment and unlock your account." : "") + '</div>'
    + '<div class="row gate-row"><button class="btn sm" id="gRef">' + icon("clock") + ' Refresh status</button><button class="btn sm ghost" id="gOut">Sign out</button></div>'
    + '<p class="muted small" style="text-align:center;margin:12px 0 0">Signed in as ' + esc(email) + '</p>');
  const msg = (t, ok) => { const m = $("#gMsg", el); m.textContent = t; m.className = "gate-msg" + (ok ? " ok" : t ? " bad" : ""); };
  $("#gSave", el).onclick = async () => { const v = $("#gNote", el).value.trim(); if (!v) return msg("Type your Cash App name or note first."); try { await savePaymentNote(v); msg("Saved: we'll match your payment and unlock your account.", true); } catch (x) { msg(err(x)); } };
  $("#gRef", el).onclick = async () => { try { await refreshStatus(false); const st = auth.get().profile; if (st && st.status === "pending") { msg("Still pending. Approval is done by hand, usually the same day.", true); } } catch (x) { msg(err(x)); } };
  $("#gOut", el).onclick = () => signOut();
}
function denied(el) {
  el.innerHTML = card('<h2 class="h2 gate-title">Access <span class="glow-text">not approved</span></h2><p class="muted gate-sub">Sorry, we couldn\'t match a payment to this account, so it wasn\'t approved. If you think this is a mistake, reach out to ' + esc(CASHTAG_NAME) + ' on Cash App (' + esc(CASHTAG) + ') with your account email.</p><p class="muted small" style="text-align:center">' + esc(auth.get().user.email) + '</p><div class="row gate-row"><button class="btn sm" id="gRef">' + icon("clock") + ' Check again</button><button class="btn sm ghost" id="gOut">Sign out</button></div>');
  $("#gRef", el).onclick = () => refreshStatus(false).catch(x => toast(err(x)));
  $("#gOut", el).onclick = () => signOut();
}
function newPassword(el) {
  el.innerHTML = card('<h2 class="h2 gate-title">Choose a new <span class="glow-text">password</span></h2><form id="gForm"><label class="f" for="gPw">New password</label><input class="in" id="gPw" type="password" autocomplete="new-password" placeholder="At least 8 characters"><div class="gate-msg" id="gMsg"></div><button class="btn primary block" id="gGo" type="submit" style="margin-top:14px">' + icon("check") + ' Save password</button></form>');
  $("#gForm", el).onsubmit = async (e) => { e.preventDefault(); const pw = $("#gPw", el).value, m = $("#gMsg", el);
    if (pw.length < 8) { m.textContent = "Use at least 8 characters."; m.className = "gate-msg bad"; return; }
    try { await setNewPassword(pw); toast("Password saved ✔"); } catch (x) { m.textContent = err(x); m.className = "gate-msg bad"; } };
}
export { APP_PRICE };
