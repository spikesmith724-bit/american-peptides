// American Peptides reference library — commonly referenced reconstitution protocols.
// Educational only; not medical advice. Fields:
// n name, c category, f focus, mg vial amount (or IU), w BAC water mL, d dose [low, high?], u dose unit (mcg|mg|iu),
// listed units on a U-100 syringe as published, t timing, fr frequency, cy cycle, b blend [[name, mg, doseLabel]], note
export const CATEGORIES = ["Fat Loss", "Healing", "Longevity", "Immunity", "Cognition", "Sexual Health", "Muscle", "Sleep", "Hormonal", "Bioregulators"];
const FIVE2 = "5 days on, 2 off", C88 = "8 wks on, 8 wks off", BIO_FR = "30 days in a row", BIO_CY = "1 mo on, 2 mo off · 2–3× per year";
export const LIBRARY = [
  { n: "Ipamorelin", c: "Fat Loss", f: "GH secretagogue", mg: 10, w: 3, d: [300], u: "mcg", listed: "9", t: "AM / PM", fr: FIVE2, cy: C88 },
  { n: "Tesamorelin", c: "Fat Loss", f: "GHRH analog", mg: 10, w: 2, d: [1], u: "mg", listed: "20", t: "AM / PM", fr: FIVE2, cy: C88 },
  { n: "AOD-9604", c: "Fat Loss", f: "GH fragment", mg: 5, w: 2, d: [300], u: "mcg", listed: "11", t: "AM", fr: FIVE2, cy: C88 },
  { n: "Semaglutide", c: "Fat Loss", f: "GLP-1 agonist", mg: 3, w: 2, d: [250], u: "mcg", listed: "17", t: "AM", fr: "Once per week", cy: C88 },
  { n: "Tirzepatide", c: "Fat Loss", f: "GIP / GLP-1 agonist", mg: 10, w: 2, d: [0.5], u: "mg", listed: "10", t: "AM", fr: "3× per week", cy: "8 wks on, 8 wks off or until goal" },
  { n: "Retatrutide", c: "Fat Loss", f: "GIP / GLP-1 / glucagon agonist", mg: 10, w: 2, d: [0.5, 1], u: "mg", listed: "10–20", t: "AM", fr: "3–4× per week", cy: "8 wks on, 8 wks off or until goal" },
  { n: "MOTS-c", c: "Fat Loss", f: "Mitochondrial peptide", mg: 10, w: 2, d: [1], u: "mg", listed: "20", t: "AM", fr: FIVE2, cy: C88 },
  { n: "Ipamorelin / CJC-1295 (no DAC)", c: "Fat Loss", f: "GH blend", w: 2, listed: "10", t: "AM / PM", fr: FIVE2, cy: C88, b: [["Ipamorelin", 5, "250 mcg"], ["CJC-1295 (no DAC)", 5, "250 mcg"]] },
  { n: "Cagrilintide", c: "Fat Loss", f: "Amylin analog · appetite", mg: 5, w: 2, d: [250], u: "mcg", listed: "10", t: "AM", fr: "Every 3 days", cy: "8 wks on, 8 wks off or as needed" },
  { n: "Tesamorelin / Ipamorelin", c: "Fat Loss", f: "Fat loss / muscle blend", w: 2, listed: "10", t: "AM / PM", fr: FIVE2, cy: C88, b: [["Tesamorelin", 6, "300 mcg"], ["Ipamorelin", 2, "100 mcg"]] },
  { n: "Triple Threat (NAD+ / MOTS-c / 5-Amino-1MQ)", c: "Fat Loss", f: "Fat loss / energy blend", w: 2, listed: "20", t: "AM", fr: "3–4× per week", cy: C88, b: [["NAD+", 100, "10 mg"], ["MOTS-c", 10, "1 mg"], ["5-Amino-1MQ", 10, "1 mg"]] },
  { n: "5-Amino-1MQ", c: "Fat Loss", f: "NNMT inhibitor · energy", mg: 10, w: 2, d: [1], u: "mg", listed: "20", t: "AM", fr: FIVE2, cy: C88 },
  { n: "BPC-157", c: "Healing", f: "Tissue & gut repair research", mg: 10, w: 2, d: [500], u: "mcg", listed: "10", t: "AM / PM", fr: "Every day", cy: C88 },
  { n: "TB-500", c: "Healing", f: "Thymosin β4 fragment", mg: 10, w: 2, d: [500], u: "mcg", listed: "10", t: "AM", fr: "Every day", cy: C88 },
  { n: "GHK-Cu", c: "Healing", f: "Copper peptide · skin", mg: 50, w: 3, d: [1.7], u: "mg", listed: "10", t: "AM", fr: "Every day", cy: C88 },
  { n: "BPC-157 / TB-500 (5 mg / 5 mg)", c: "Healing", f: "Recovery blend", w: 2, listed: "10", t: "AM / PM", fr: "Every day", cy: C88, b: [["BPC-157", 5, "250 mcg"], ["TB-500", 5, "250 mcg"]] },
  { n: "GLOW (GHK-Cu / BPC-157 / TB-500)", c: "Healing", f: "Healing / beauty blend", w: 2, listed: "10", t: "AM or PM", fr: FIVE2, cy: C88, b: [["GHK-Cu", 50, "2.5 mg"], ["BPC-157", 10, "500 mcg"], ["TB-500", 10, "500 mcg"]] },
  { n: "KLOW (GHK-Cu / BPC-157 / TB-500 / KPV)", c: "Healing", f: "Healing / recovery blend", w: 2, listed: "10", t: "AM or PM", fr: FIVE2, cy: C88, b: [["GHK-Cu", 50, "2.5 mg"], ["BPC-157", 10, "500 mcg"], ["TB-500", 10, "500 mcg"], ["KPV", 10, "500 mcg"]] },
  { n: "ARA-290", c: "Healing", f: "Healing / neuropathy research", mg: 15, w: 1, d: [1.5], u: "mg", listed: "10", t: "AM", fr: FIVE2, cy: C88 },
  { n: "CJC-1295 (no DAC)", c: "Longevity", f: "GHRH analog", mg: 10, w: 3, d: [200], u: "mcg", listed: "6", t: "PM", fr: FIVE2, cy: C88 },
  { n: "Epitalon", c: "Longevity", f: "Telomere research", mg: 20, w: 2, d: [2], u: "mg", listed: "20", t: "PM", fr: "Every day", cy: "20 days in a row · 3× per year" },
  { n: "Thymalin / Thymogen", c: "Longevity", f: "Thymic peptide", mg: 20, w: 2, d: [2], u: "mg", listed: "20", t: "PM", fr: "Every day", cy: "20 days in a row · 3× per year" },
  { n: "SS-31", c: "Longevity", f: "Mitochondria-targeted", mg: 10, w: 2, d: [500], u: "mcg", listed: "10", t: "AM", fr: FIVE2, cy: C88 },
  { n: "NAD+", c: "Longevity", f: "Coenzyme · cellular energy", mg: 500, w: 5, d: [100], u: "mg", listed: "100", t: "AM", fr: "2–3× per week", cy: "As needed", note: "100 units is a full 1 mL syringe." },
  { n: "FOXO4-DRI", c: "Longevity", f: "Senescence research", mg: 10, w: 2, d: [1], u: "mg", listed: "20", t: "AM", fr: FIVE2, cy: "2 weeks · repeat 2–3× per year" },
  { n: "Thymosin Alpha-1", c: "Immunity", f: "Immune modulation", mg: 10, w: 2, d: [1.5], u: "mg", listed: "30", t: "AM", fr: FIVE2, cy: C88 },
  { n: "LL-37", c: "Immunity", f: "Antimicrobial peptide", mg: 5, w: 2, d: [125], u: "mcg", listed: "5", t: "AM", fr: "Every day", cy: "50 days on, 4 weeks off" },
  { n: "VIP", c: "Immunity", f: "Vasoactive intestinal peptide", mg: 5, w: 5, d: [50], u: "mcg", listed: "5", t: "AM / PM", fr: "Every day", cy: C88 },
  { n: "KPV", c: "Immunity", f: "Anti-inflammatory tripeptide", mg: 10, w: 2, d: [500], u: "mcg", listed: "10", t: "AM", fr: FIVE2, cy: C88 },
  { n: "Melanotan 1", c: "Cognition", f: "Listed as cognitive enhancement", mg: 10, w: 2, d: [250], u: "mcg", listed: "5", t: "AM", fr: "2 days per week", cy: C88, note: "Published under cognitive enhancement; melanotan-1 (afamelanotide) is mainly studied for skin pigmentation." },
  { n: "Semax / NA-Semax Amidate", c: "Cognition", f: "Nootropic peptide", mg: 30, w: 3, d: [1], u: "mg", listed: "10", t: "AM", fr: "2–3× per week", cy: C88 },
  { n: "Selank / NA-Selank Amidate", c: "Cognition", f: "Anxiolytic peptide", mg: 30, w: 3, d: [1], u: "mg", listed: "10", t: "AM", fr: "2–3× per week", cy: C88 },
  { n: "P21", c: "Cognition", f: "Cognition / neuro", mg: 10, w: 2, d: [250], u: "mcg", listed: "5", t: "AM", fr: "3–4× per week", cy: C88 },
  { n: "PE-22-28", c: "Cognition", f: "Cognition / mood", mg: 10, w: 2, d: [250], u: "mcg", listed: "5", t: "AM", fr: "3–4× per week", cy: C88 },
  { n: "PT-141", c: "Sexual Health", f: "Melanocortin agonist", mg: 10, w: 2, d: [500], u: "mcg", listed: "10", t: "30 min before activity", fr: "As needed", cy: "As needed" },
  { n: "Oxytocin", c: "Sexual Health", f: "Neuropeptide", mg: 10, w: 10, d: [50], u: "mcg", listed: "5", t: "AM", fr: "As needed", cy: "As needed" },
  { n: "Kisspeptin", c: "Sexual Health", f: "Reproductive signaling", mg: 5, w: 2, d: [125], u: "mcg", listed: "5", t: "1 hr before bed", fr: "Every day", cy: "30 days on, 30 days off" },
  { n: "IGF-1 LR3", c: "Muscle", f: "Muscle building", mg: 1, w: 1, d: [50], u: "mcg", listed: "5", t: "AM", fr: "10 days in a row", cy: "10 days on, 4 weeks off" },
  { n: "Follistatin 344", c: "Muscle", f: "Myostatin binding", mg: 1, w: 2, d: [50], u: "mcg", listed: "10", t: "30 min pre-workout (IM)", fr: "Training days", cy: C88 },
  { n: "L-Carnitine (600 mg/mL)", c: "Muscle", f: "Pre-mixed · 20 mL bottle", mg: 600, w: 1, d: [200, 600], u: "mg", listed: "33–100", t: "AM", fr: "Every day", cy: "As needed", premixed: true, note: "Comes pre-mixed at 600 mg/mL, so no BAC water is added." },
  { n: "DSIP", c: "Sleep", f: "Delta sleep-inducing peptide", mg: 5, w: 2, d: [250], u: "mcg", listed: "10", t: "1–3 hrs before bed", fr: FIVE2, cy: C88 },
  { n: "Sermorelin", c: "Hormonal", f: "GHRH(1-29)", mg: 10, w: 2, d: [250], u: "mcg", listed: "5", t: "PM (before bed)", fr: "Monday–Friday", cy: C88 },
  { n: "HCG", c: "Hormonal", f: "Hormonal support", iu: 5000, w: 2, d: [250, 500], u: "iu", listed: "10–20", t: "AM", fr: "2–3× per week", cy: "As needed" },
  { n: "HMG", c: "Hormonal", f: "Hormonal support", iu: 75, w: 0.5, d: [75], u: "iu", listed: "50", t: "AM", fr: "3× per week", cy: "As needed" },
  ...[["Bronchogen", "Lungs"], ["Cardiogen", "Heart"], ["Cartalax", "Joint health"], ["Chonluten", "Respiratory health"], ["Cortagen", "Brain health"], ["Livagen", "Liver health"], ["Ovagen", "Liver / stomach health"], ["Pancragen", "Pancreas health"], ["Pinealon", "Brain health"], ["Prostamax", "Prostate health"], ["Testagen", "Male hormones"], ["Thymagen", "Immune health"], ["Vesugen", "Blood flow / vascular"], ["Vesilute", "Bladder / prostate"], ["Vilon", "Thymus health / inflammation"]]
    .map(([n, f]) => ({ n, c: "Bioregulators", f, mg: 20, w: 2, d: [2], u: "mg", listed: "20", t: "AM / PM", fr: BIO_FR, cy: BIO_CY })),
];
export const BIOREG_NOTE = "Commonly cited guidance: don't run more than 5 bioregulators at the same time.";
export const LIB_NOTE = "Commonly referenced protocols compiled for education only. Not medical advice and not a recommendation. Doses, timing and cycles vary, so talk to a licensed professional.";

// Math check: units = dose ÷ (amount ÷ water) × 100
const toMg = (v, u) => u === "mcg" ? v / 1000 : v;
const r1 = (x) => Math.round(x * 10) / 10;
export function check(e) {
  if (e.b) { const units = parseFloat(e.listed); const rows = e.b.map(([name, mg, label]) => ({ name, mg, label, calc: (mg * 1000 / e.w) * units / 100 }));
    return { units: [units], rows, ok: rows.every(r => { const m = r.label.match(/([\d.]+)\s*(mcg|mg)/); return m && Math.abs(toMg(+m[1], m[2]) * 1000 - r.calc) / r.calc < 0.05; }) }; }
  const amt = e.iu ?? e.mg, conc = amt / e.w;
  const units = e.d.map(x => r1((e.u === "iu" ? x : toMg(x, e.u)) / conc * 100));
  const listed = String(e.listed).split(/[–-]/).map(Number);
  const ok = units.every((u, i) => Math.abs(u - (listed[i] ?? listed[0])) <= 0.6);
  return { units, conc, ok, listed };
}
export const doseLabel = (e) => e.b ? e.b.map(x => x[2]).join(" / ") : e.d.map(x => x + (e.u === "iu" ? " IU" : " " + e.u)).join("–");
export const amountLabel = (e) => e.b ? e.b.map(x => x[1] + " mg").join(" / ") : e.iu ? e.iu + " IU" : e.mg + (e.premixed ? " mg/mL" : " mg");
export function calcLink(e) {
  if (e.b) return "#/calculator?blend=" + encodeURIComponent(e.b.map(x => x[0] + ":" + x[1]).join(",")) + "&water=" + e.w + "&units=" + parseFloat(e.listed);
  if (e.iu) return "#/calculator?iu=" + e.iu + "&water=" + e.w + "&iudose=" + e.d[0] + "&name=" + encodeURIComponent(e.n);
  return "#/calculator?mg=" + e.mg + "&water=" + e.w + "&dose=" + e.d[0] + "&unit=" + e.u + "&name=" + encodeURIComponent(e.n);
}
