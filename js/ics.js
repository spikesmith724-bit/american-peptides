// Minimal iCalendar builder (floating local times)
const pad = (n) => String(n).padStart(2, "0");
const dt = (date, time = "08:00") => date.replace(/-/g, "") + "T" + time.replace(":", "") + "00";
const escTxt = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, m => "\\" + m);
export function buildICS(events, calName = "American Peptides") {
  const now = new Date(); const stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + "T" + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + "00Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//American Peptides//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:" + escTxt(calName)];
  for (const e of events) {
    lines.push("BEGIN:VEVENT", "UID:" + e.uid + "@american-peptides", "DTSTAMP:" + stamp, "DTSTART:" + dt(e.date, e.time), "DURATION:PT15M", "SUMMARY:" + escTxt(e.title));
    if (e.desc) lines.push("DESCRIPTION:" + escTxt(e.desc));
    if (e.rrule) lines.push("RRULE:" + e.rrule);
    if (e.alarm != null && e.alarm >= 0) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + escTxt(e.title), "TRIGGER:-PT" + Math.round(e.alarm) + "M", "END:VALARM");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(l => l.length > 74 ? l.match(/.{1,74}/g).join("\r\n ") : l).join("\r\n");
}
export const BYDAY = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
export const untilStamp = (date) => date.replace(/-/g, "") + "T235900";
