import { $, $$, esc, icon, ico, reduced } from "../util.js";
import { ask } from "../assistant/engine.js";
import { STARTERS } from "../assistant/kb.js";
import { DISCLAIMER } from "../data.js";

const history = []; // session memory: [{role, text, html, related, actions}]
export function render(el) {
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Liberty Guide</div><h1 class="h2" style="margin-top:8px">Ask <span class="glow-text">Liberty</span></h1><p class="sub">A built-in guide for reconstitution math, syringe units, storage, COAs and using this app. Runs on your device.</p></div><span class="tag">Built-in guide · not AI</span></div>
  <div class="card chat-pane" style="min-height:60vh">
    <div id="msgs" class="list" style="flex:1;overflow:auto;max-height:62vh;padding-right:4px"></div>
    <div class="chips" id="starters" style="margin:12px 0"></div>
    <form class="composer" id="cf"><input class="in" id="ci" placeholder="Ask a question or type “5 mg in 2 mL, 250 mcg”" autocomplete="off" enterkeyhint="send"><button class="btn primary" aria-label="Send">${icon("arrow")}</button></form>
  </div>
  <p class="muted small" style="text-align:center">Liberty is a built-in guide, not AI, and doesn't give medical advice or dose recommendations. ${esc(DISCLAIMER)}</p>`;
  const msgs = $("#msgs", el);
  const bubble = (role, inner) => { const d = document.createElement("div"); d.className = "lib-msg " + role;
    d.style.cssText = role === "user" ? "align-self:flex-end;max-width:85%;padding:12px 14px;border-radius:16px 16px 4px 16px;background:linear-gradient(135deg,#1e90ff,#0b57d0);color:#fff;box-shadow:0 6px 20px rgba(30,144,255,.35)"
      : "align-self:flex-start;max-width:92%;display:flex;gap:10px;align-items:flex-start";
    d.innerHTML = role === "user" ? esc(inner) : '<span class="ico red" style="width:34px;height:34px;border-radius:50%">' + icon("star") + '</span><div class="lib-body" style="padding:12px 14px;border-radius:4px 16px 16px 16px;background:rgba(0,0,0,.4);border:1px solid var(--line2);line-height:1.55;font-size:15px"></div>';
    msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
  const extras = (r) => (r.actions?.length ? '<div class="row" style="margin-top:10px">' + r.actions.map(a => '<a class="btn sm primary" href="' + esc(a.href) + '">' + esc(a.label) + '</a>').join("") + '</div>' : "") +
    (r.related?.length ? '<div class="muted small" style="margin-top:12px">Related</div><div class="chips" style="margin-top:6px">' + r.related.map(x => '<button class="chip" style="font-size:12.5px;padding:7px 10px" data-q="' + esc(x.q) + '">' + esc(x.q) + '</button>').join("") + '</div>' : "");
  async function typeInto(node, html) {
    if (reduced()) { node.innerHTML = html; return; }
    const tmp = document.createElement("div"); tmp.innerHTML = html; const full = tmp.textContent; node.textContent = "";
    for (let i = 0; i <= full.length; i += 3) { node.textContent = full.slice(0, i); msgs.scrollTop = msgs.scrollHeight; await new Promise(r => setTimeout(r, 12)); }
    node.innerHTML = html;
  }
  const renderReply = async (r, animate) => { const d = bubble("bot"); const body = $(".lib-body", d);
    const head = r.title ? '<div class="h3" style="font-size:13px;color:var(--cyan);margin-bottom:6px">' + esc(r.title) + '</div>' : "";
    if (animate) { body.innerHTML = '<span class="muted">Liberty is typing…</span>'; await new Promise(res => setTimeout(res, reduced() ? 0 : 350)); await typeInto(body, head + r.html); }
    else body.innerHTML = head + r.html;
    body.insertAdjacentHTML("beforeend", extras(r)); msgs.scrollTop = msgs.scrollHeight; };
  let busy = false;
  async function send(text) {
    text = text.trim(); if (!text || busy) return; busy = true;
    bubble("user", text); history.push({ role: "user", text }); $("#starters", el).classList.add("hide");
    const r = await ask(text, history.map(h => ({ role: h.role, text: h.text || h.html })));
    history.push({ role: "bot", ...r, related: (r.related || []).map(x => ({ q: x.q })) });
    await renderReply(r, true); busy = false;
  }
  msgs.addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (b) send(b.dataset.q); });
  $("#starters", el).innerHTML = STARTERS.map(s => '<button class="chip" style="font-size:13px" data-q="' + esc(s) + '">' + esc(s) + '</button>').join("");
  $("#starters", el).addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (b) send(b.dataset.q); });
  $("#cf", el).onsubmit = (e) => { e.preventDefault(); const i = $("#ci", el); send(i.value); i.value = ""; };
  if (history.length) $("#starters", el).classList.add("hide");
  if (!history.length) renderReply({ html: "Hey Spike, I'm <b>Liberty</b> 🇺🇸, your built-in guide (not AI). Ask me about reconstitution, syringe units, storage or COAs, or give me numbers like <b>“5 mg in 2 mL, 250 mcg dose”</b> and I'll work out the draw.", related: [], actions: [] }, false);
  else history.forEach(h => h.role === "user" ? bubble("user", h.text) : renderReply(h, false));
}
