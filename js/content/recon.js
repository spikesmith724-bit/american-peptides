// "How to Reconstitute Peptides" — content supplied by Spike, lightly edited for consistency.
import { esc, icon } from "../util.js";

export const QUICK_STEPS = [
  { t: "Clean the vials", d: "Before handling, wipe the rubber stopper on both the peptide vial and the bacteriostatic water vial with an alcohol swab. Let them air-dry for a few seconds. This helps prevent contamination." },
  { t: "Equalize pressure", d: "Draw air into your syringe equal to the volume of bacteriostatic water you plan to use. Insert the needle into the BAC water vial and inject the air first. This equalizes pressure, so drawing the water is easier and more accurate." },
  { t: "The “slow drip” technique", d: "Insert the needle into the peptide vial and aim for the glass wall. Never spray directly onto the powder. Press the plunger slowly so the water trickles gently down the side of the vial. This protects the delicate peptide structure and helps it dissolve properly." },
  { t: "Storage & handling", d: "Don't shake the vial. Gently swirl it or roll it between your palms until the powder is fully dissolved and the solution is clear. Once reconstituted, store it in the refrigerator at 36–46 °F (2–8 °C). Many reconstituted peptides stay stable for about 4–6 weeks when properly refrigerated, but check the supplier's guidance for your compound." },
];
export const SUPPLIES = ["Peptide vial (e.g., 5 mg or 10 mg)", "Bacteriostatic water (BAC water)", "Alcohol prep pads", "Mixing syringe (larger volume, e.g., 3 mL)", "Insulin syringe (U-100) for measuring doses"];
export const DETAILED = [
  { t: "Clean and prep", d: "Pop the plastic caps off both the peptide vial and the bacteriostatic water vial. Wipe both rubber stoppers thoroughly with an alcohol prep pad and let them air-dry for about 10 seconds." },
  { t: "Equalize pressure", d: "Before drawing water, pull air into your mixing syringe equal to the amount of water you plan to use (for 2 mL of water, pull 2 mL of air). Inject this air into the bacteriostatic water vial. The added pressure makes the liquid easier to draw out." },
  { t: "Draw the water", d: "Turn the bacteriostatic water vial upside down and draw the amount of water you want (e.g., 1 mL, 2 mL or 3 mL) into the syringe." },
  { t: "Inject slowly", d: "Insert the needle into the center of the peptide vial's stopper and point the tip toward the glass wall, not directly at the powder. Inject slowly so the water trickles down the glass. <b>Important:</b> peptides are fragile chains of amino acids, and spraying water directly onto the powder can damage them." },
  { t: "Dissolve gently", d: "Once the water is in, remove the syringe. Don't shake the vial. Gently swirl it in a circle until all the powder has dissolved and the solution is clear." },
];
export const WHY = "Most research peptides (such as BPC-157, TB-500, semaglutide and tirzepatide) come as a lyophilized (freeze-dried) powder in a vial. To use them, the powder is reconstituted by mixing it with a liquid, usually bacteriostatic water. The calculator takes out the guesswork: it turns the peptide amount (mg) and water volume (mL) into syringe units and mcg for a standard U-100 insulin syringe.";
export const MATH = [
  ["Know your concentration", "A 5 mg vial plus 2 mL of water = <b>2.5 mg per mL</b>."],
  ["Convert to micrograms", "1 mg = 1,000 mcg, so the solution is <b>2,500 mcg per mL</b>."],
  ["Syringe units", "On a standard U-100 insulin syringe, <b>1 mL = 100 units</b>."],
  ["Per unit", "100 units = 2,500 mcg, so <b>1 unit = 25 mcg</b>."],
  ["Your draw", "For a 250 mcg example dose, draw <b>10 units</b>."],
];
export const FAQ = [
  { q: "How do I calculate peptide reconstitution?", a: "Divide the total peptide amount (mg) by the volume of bacteriostatic water you add (mL) to get the concentration. For example, 5 mg of peptide in 2 mL of water = 2.5 mg/mL (2,500 mcg/mL). Then divide your dose by the concentration to get the volume to draw. The calculator does this math instantly.", k: ["calculate reconstitution", "reconstitution math", "calculate peptide"] },
  { q: "How much water should I mix with peptides?", a: "It depends on the concentration you want and how easy you want doses to measure. Common amounts are 1, 2 or 3 mL per vial. Less water means a higher concentration and a smaller volume per dose. More water means a lower concentration, so small doses are easier to measure. Many people use 1–2 mL for a 5 mg vial or 2–3 mL for a 10 mg vial.", k: ["how much water mix", "water with peptides", "how much bac water"] },
  { q: "How much bacteriostatic water for 10 mg of BPC-157?", a: "Adding 2 mL gives 5 mg/mL (5,000 mcg/mL). For a 250 mcg example dose, that's 5 units on a U-100 insulin syringe. 1 mL gives 10 mg/mL (2.5 units per 250 mcg), and 3 mL gives about 3.33 mg/mL (7.5 units per 250 mcg).", k: ["10mg bpc", "10 mg bpc-157", "bpc-157 water", "bpc water"] },
  { q: "How do I reconstitute peptides?", a: "Clean both vial stoppers with alcohol. Draw bacteriostatic water into a syringe, then slowly inject it into the peptide vial with the needle aimed at the glass wall, so the water trickles down gently. Never spray directly onto the powder. Then gently swirl (don't shake) until the powder fully dissolves, and store the vial refrigerated at 36–46 °F.", k: ["how reconstitute", "reconstitute peptides", "mix peptides"] },
  { q: "What's the difference between bacteriostatic water and sterile water?", a: "Bacteriostatic water contains 0.9% benzyl alcohol, a preservative that slows bacterial growth, so the vial can be used multiple times over several weeks. Sterile water has no preservative and is generally meant for single use, because bacteria can grow once the seal is broken.", k: ["bacteriostatic vs sterile", "sterile water difference", "bac vs sterile"] },
  { q: "Does BPC-157 need to be refrigerated?", a: "Yes. Once reconstituted with bacteriostatic water, nearly all peptides (including BPC-157, CJC-1295 and GLP-1 agonists) are stored in the refrigerator at 36–46 °F to stay stable. They typically remain stable for about 4–6 weeks, depending on the compound.", k: ["bpc refrigerate", "refrigerated", "need fridge", "refrigerate peptide"] },
  { q: "Why is my peptide solution cloudy?", a: "Most peptides make a clear solution. If it's still cloudy or has floating particles after swirling, let it sit for a few minutes. If it still doesn't dissolve, the peptide may be degraded or low-purity. Set it aside and contact the supplier.", k: ["cloudy", "solution cloudy", "particles"] },
];
export const RECON_NOTE = "General educational information only. Not medical advice. Follow the supplier's instructions and talk to a licensed professional about any health decision.";

export const stepCards = (steps, big = true) => '<div class="stepcards stagger">' + steps.map((s, i) => `<div class="stepcard${big ? "" : " sm"}"><div class="stepnum">${String(i + 1).padStart(2, "0")}</div><div><h3 class="h3">${esc(s.t)}</h3><p>${s.d}</p></div></div>`).join("") + '</div>';
export const faqHTML = (items = FAQ) => '<div class="faq">' + items.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("") + '</div>';
export const mathCTA = '<a class="btn primary" href="#/calculator?mg=5&water=2&dose=250&unit=mcg">' + icon("calc") + ' Open calculator with 5 mg · 2 mL · 250 mcg</a>';

export function compactSection() {
  return `<section class="card" style="margin-top:16px"><div class="row between"><div><div class="eyebrow">Guide</div><h2 class="h2" style="margin-top:6px">How to reconstitute</h2></div><a class="btn sm" href="#/learn/how-to-reconstitute">Full guide ${icon("arrow")}</a></div>
   ${stepCards(QUICK_STEPS, false)}
   <h3 class="h3" style="margin:18px 0 8px">FAQ</h3>${faqHTML()}
   <p class="muted small" style="margin-top:12px">${esc(RECON_NOTE)}</p></section>`;
}
