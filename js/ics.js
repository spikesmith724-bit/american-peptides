// Minimal iCalendar builder (floating local times) with optional reminder alarms
const pad = (n) => String(n).padStart(2, "0");
const dt = (date, time = "08:00") => date.replace(/-/g, "") + "T" + time.replace(":", "") + "00";
const escTxt = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, m => "\\" + m);
// alarm: minutes before (legacy). alarms: list of minutes before, e.g. [10, 0] -> TRIGGER:-PT10M and TRIGGER:PT0M
const trig = (m) => { m = Math.round(m); return m > 0 ? "-PT" + m + "M" : m < 0 ? "PT" + (-m) + "M" : "PT0M"; };
export function buildICS(events, calName = "American Peptides") {
  const now = new Date(); const stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + "T" + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + "00Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//American Peptides//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:" + escTxt(calName)];
  for (const e of events) {
    lines.push("BEGIN:VEVENT", "UID:" + e.uid + "@american-peptides", "DTSTAMP:" + stamp, "DTSTART:" + dt(e.date, e.time), "DURATION:PT15M", "SUMMARY:" + escTxt(e.title));
    if (e.desc) lines.push("DESCRIPTION:" + escTxt(e.desc));
    if (e.rrule) lines.push("RRULE:" + e.rrule);
    const alarms = Array.isArray(e.alarms) ? e.alarms : (e.alarm != null && e.alarm >= 0 ? [e.alarm] : []);
    for (const m of alarms) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + escTxt(e.alarmText || e.title), "TRIGGER:" + trig(m), "END:VALARM");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(l => l.length > 74 ? l.match(/.{1,74}/g).join("\r\n ") : l).join("\r\n") + "\r\n";
}
export const BYDAY = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
export const untilStamp = (date) => date.replace(/-/g, "") + "T235900";
// First date on/after `from` whose weekday is in days ([Mon..Sun] truthy array)
export function firstOn(from, days) {
  const d = new Date(from + "T12:00:00");
  for (let i = 0; i < 7; i++) { if (days[(d.getDay() + 6) % 7]) break; d.setDate(d.getDate() + 1); }
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
// iPhone: open the share sheet (Add to Calendar / Save to Files). Elsewhere: download the .ics file.
export async function shareICS(name, text) {
  try {
    if (typeof File === "function" && navigator.share) {
      const file = new File([text], name, { type: "text/calendar" });
      let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch {}
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      if (can || ios) { try { await navigator.share({ files: [file], title: name }); return "shared"; } catch (e) { if (e && e.name === "AbortError") return "cancelled"; } }
    }
  } catch {}
  const blob = new Blob([text], { type: "text/calendar" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "downloaded";
}
