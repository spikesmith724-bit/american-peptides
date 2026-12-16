// Static content: navigation, research map, templates, education
export const NAV = [
  { id: "home", path: "/", label: "Home", icon: "home" },
  { id: "calculator", path: "/calculator", label: "Calculator", icon: "calc" },
  { id: "planner", path: "/planner", label: "Planner", icon: "planner" },
  { id: "mystack", path: "/my-stack", label: "My Stack", icon: "stack" },
  { id: "research", path: "/research", label: "Research", icon: "research" },
  { id: "library", path: "/library", label: "Library", icon: "vial" },
  { id: "order", path: "/order-builder", label: "Order Builder", icon: "cart" },
  { id: "vendors", path: "/vendors", label: "Vendors", icon: "store" },
  { id: "learn", path: "/learn", label: "Learn", icon: "learn" },
  { id: "assistant", path: "/assistant", label: "Liberty Guide", icon: "ai" },
  { id: "chat", path: "/chat", label: "Live Chat", icon: "chat" },
  { id: "groupbuys", path: "/group-buys", label: "Group Buys", icon: "users" },
];
export const TABS = ["home", "calculator", "planner", "research", "more"];

export const COMPOUNDS = {
  "BPC-157": "Synthetic 15-amino-acid peptide derived from a gastric protein; studied mostly in animal models of tissue and gut injury.",
  "TB-500": "Synthetic fragment related to thymosin beta-4, a protein involved in actin regulation and cell migration; researched in wound-repair models.",
  "GHK-Cu": "Naturally occurring copper-binding tripeptide; studied in skin, wound-healing and gene-expression research.",
  "KPV": "Tripeptide fragment of alpha-MSH; investigated in laboratory models of inflammation and the gut.",
  "Larazotide": "Octapeptide studied in clinical trials as a tight-junction regulator in celiac disease.",
  "LL-37": "Human cathelicidin antimicrobial peptide; studied in innate-immunity research.",
  "Thymosin Alpha-1": "Thymus-derived peptide studied for immune modulation; approved as a medicine in some countries.",
  "Semaglutide": "GLP-1 receptor agonist; an FDA-approved prescription medicine for type 2 diabetes and chronic weight management.",
  "Tirzepatide": "Dual GIP/GLP-1 receptor agonist; an FDA-approved prescription medicine.",
  "Retatrutide": "Investigational triple GIP/GLP-1/glucagon receptor agonist being studied in clinical trials.",
  "Cagrilintide": "Long-acting amylin analog being studied in clinical trials, alone and combined with semaglutide.",
  "AOD-9604": "Modified fragment of human growth hormone (176-191) studied in fat-metabolism research.",
  "5-Amino-1MQ": "Small molecule (not a peptide) that inhibits the enzyme NNMT; studied in preclinical metabolism research.",
  "MOTS-c": "Mitochondria-derived peptide studied for its role in metabolic regulation.",
  "Tesamorelin": "GHRH analog; FDA-approved to reduce excess abdominal fat in HIV-associated lipodystrophy.",
  "CJC-1295": "Synthetic GHRH analog studied for its effect on growth-hormone release.",
  "Ipamorelin": "Selective ghrelin-receptor agonist studied for growth-hormone release.",
  "Sermorelin": "GHRH(1-29) analog historically used in the diagnosis and treatment of growth-hormone deficiency.",
  "Semax": "Synthetic ACTH(4-10) analog developed in Russia; studied in neurology research.",
  "Selank": "Synthetic analog of tuftsin developed in Russia; studied in anxiety and stress research.",
  "Dihexa": "Angiotensin IV analog studied in preclinical cognition models.",
  "Pinealon": "Short synthetic peptide studied in neuroprotection research, mainly in Russia.",
  "Cerebrolysin": "Peptide mixture derived from porcine brain; studied in stroke and dementia research.",
  "Oxytocin": "Hormone and neuropeptide studied in social bonding, stress and reproduction.",
  "DSIP": "Delta sleep-inducing peptide; a neuropeptide studied in sleep research since the 1970s.",
  "Epitalon": "Synthetic tetrapeptide based on epithalamin; studied in telomere and aging research.",
  "SS-31 (Elamipretide)": "Mitochondria-targeted tetrapeptide studied in clinical trials for mitochondrial disease.",
  "NAD+": "Coenzyme (not a peptide) central to cellular energy metabolism; widely studied in aging research.",
  "Humanin": "Mitochondria-derived peptide studied for cell-protective effects.",
  "Glutathione": "Tripeptide antioxidant made by the body; studied in oxidative-stress research.",
  "Follistatin": "Glycoprotein that binds myostatin and activin; studied in muscle research.",
  "IGF-1 LR3": "Long-acting IGF-1 analog used mainly in cell-culture research.",
  "Matrixyl (Palmitoyl Pentapeptide-4)": "Cosmetic peptide studied for effects on skin collagen.",
  "Argireline (Acetyl Hexapeptide-8)": "Cosmetic peptide studied for the appearance of expression lines.",
  "Melanotan II": "Synthetic alpha-MSH analog studied for pigmentation; not approved, with documented safety concerns.",
  "PT-141 (Bremelanotide)": "Melanocortin receptor agonist; FDA-approved (Vyleesi) for low sexual desire in premenopausal women.",
  "Kisspeptin-10": "Neuropeptide studied for its role in reproductive-hormone signaling.",
  "Gonadorelin": "Synthetic GnRH used in diagnostics and studied in reproductive-hormone research.",
};

export const AREAS = [
  { id: "healing", name: "Healing & Recovery", emoji: "🛡️", blurb: "Tissue, tendon, joint and overall recovery research.", angles: [
    { name: "Muscle", c: ["BPC-157", "TB-500", "IGF-1 LR3"] },
    { name: "Tendon / Ligament", c: ["BPC-157", "TB-500", "GHK-Cu"] },
    { name: "Joint / Cartilage", c: ["BPC-157", "TB-500", "GHK-Cu"] },
    { name: "General recovery", c: ["BPC-157", "TB-500", "Thymosin Alpha-1"] } ] },
  { id: "gut", name: "Gut & Inflammation", emoji: "🔥", blurb: "Gut lining, inflammation and immune research.", angles: [
    { name: "Gut lining", c: ["BPC-157", "Larazotide", "KPV"] },
    { name: "Inflammation", c: ["KPV", "BPC-157", "Thymosin Alpha-1"] },
    { name: "Immune support", c: ["Thymosin Alpha-1", "LL-37"] } ] },
  { id: "weight", name: "Weight & Metabolism", emoji: "⚡", blurb: "Appetite signaling, fat metabolism and insulin sensitivity.", angles: [
    { name: "Appetite & incretins", c: ["Semaglutide", "Tirzepatide", "Retatrutide", "Cagrilintide"] },
    { name: "Fat metabolism", c: ["AOD-9604", "Tesamorelin", "5-Amino-1MQ"] },
    { name: "Insulin sensitivity", c: ["MOTS-c", "Semaglutide", "Tirzepatide"] } ] },
  { id: "cognition", name: "Cognition & Focus", emoji: "🧠", blurb: "Focus, mood and neuroprotection research.", angles: [
    { name: "Focus & memory", c: ["Semax", "Dihexa", "Pinealon"] },
    { name: "Mood & stress", c: ["Selank", "Semax", "Oxytocin"] },
    { name: "Neuroprotection", c: ["Cerebrolysin", "Pinealon", "Semax"] } ] },
  { id: "sleep", name: "Sleep & Recovery", emoji: "🌙", blurb: "Sleep quality and the growth-hormone axis.", angles: [
    { name: "Sleep quality", c: ["DSIP", "Epitalon"] },
    { name: "Growth-hormone axis", c: ["CJC-1295", "Ipamorelin", "Sermorelin"] } ] },
  { id: "energy", name: "Energy & Mitochondria", emoji: "🔋", blurb: "Mitochondrial function and cellular energy.", angles: [
    { name: "Mitochondrial function", c: ["SS-31 (Elamipretide)", "MOTS-c", "Humanin"] },
    { name: "Cellular energy", c: ["NAD+", "MOTS-c"] },
    { name: "Oxidative stress", c: ["Glutathione", "SS-31 (Elamipretide)"] } ] },
  { id: "longevity", name: "Longevity", emoji: "⏳", blurb: "Aging biology, immune aging and skin aging.", angles: [
    { name: "Aging biology", c: ["Epitalon", "Humanin", "NAD+"] },
    { name: "Immune aging", c: ["Thymosin Alpha-1", "Epitalon"] },
    { name: "Skin aging", c: ["GHK-Cu", "Matrixyl (Palmitoyl Pentapeptide-4)"] } ] },
  { id: "body", name: "Body Composition", emoji: "💪", blurb: "Lean mass, visceral fat and GH secretagogues.", angles: [
    { name: "Lean mass", c: ["CJC-1295", "Ipamorelin", "Follistatin", "IGF-1 LR3"] },
    { name: "Visceral fat", c: ["Tesamorelin", "AOD-9604"] },
    { name: "GH secretagogues", c: ["Ipamorelin", "Sermorelin", "Tesamorelin"] } ] },
  { id: "skin", name: "Skin & Hair", emoji: "✨", blurb: "Skin quality, hair and pigmentation research.", angles: [
    { name: "Skin quality", c: ["GHK-Cu", "Matrixyl (Palmitoyl Pentapeptide-4)", "Argireline (Acetyl Hexapeptide-8)"] },
    { name: "Hair", c: ["GHK-Cu"] },
    { name: "Pigmentation", c: ["Melanotan II"] } ] },
  { id: "sexual", name: "Sexual Health", emoji: "❤️", blurb: "Libido and reproductive-hormone signaling.", angles: [
    { name: "Libido", c: ["PT-141 (Bremelanotide)", "Kisspeptin-10", "Oxytocin"] },
    { name: "Hormone signaling", c: ["Kisspeptin-10", "Gonadorelin"] } ] },
];
export const pubmed = (name) => "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(name.replace(/\s*\(.*\)/, ""));

// Starter templates: compound names only — every dose is user-entered.
export const TEMPLATES = [
  { id: "wolverine", name: "Wolverine Stack", items: ["BPC-157", "TB-500"] },
  { id: "glow", name: "GLOW Stack", items: ["BPC-157", "TB-500", "GHK-Cu"] },
  { id: "klow", name: "KLOW Stack", items: ["BPC-157", "TB-500", "GHK-Cu", "KPV"] },
  { id: "cjcipa", name: "CJC-1295 / Ipamorelin", items: ["CJC-1295", "Ipamorelin"] },
  { id: "semaxselank", name: "Semax + Selank", items: ["Semax", "Selank"] },
  { id: "gut", name: "Gut Support", items: ["BPC-157", "KPV", "Larazotide"] },
  { id: "mito", name: "Mito Stack", items: ["SS-31 (Elamipretide)", "MOTS-c", "NAD+"] },
  { id: "tesaipa", name: "Tesamorelin + Ipamorelin", items: ["Tesamorelin", "Ipamorelin"] },
];
export const VIAL_SIZES = [2, 5, 10, 15, 20, 30, 50];

export const LEARN = [
  { id: "reconstitution", title: "Reconstitution basics", icon: "flask", body: `
<p>Many research peptides ship as a freeze-dried (lyophilized) powder. <b>Reconstitution</b> means adding a measured volume of liquid — usually bacteriostatic water — so the powder dissolves into a solution of known concentration.</p>
<h3>The core formula</h3>
<p><b>Concentration = amount in vial ÷ volume of water added.</b> A 5 mg vial with 2 mL of water is 2.5 mg/mL (2,500 mcg/mL). Adding more water does not change how much peptide is in the vial — it only spreads it out, so each unit on the syringe holds less.</p>
<h3>General handling practices</h3>
<ul><li>Wash hands and work on a clean surface. Wipe both rubber stoppers with an alcohol swab and let them dry.</li>
<li>Use a new sterile syringe and needle. Draw the water, then insert it into the peptide vial and let the water run slowly down the inside wall rather than spraying it onto the powder.</li>
<li>Swirl or roll gently until clear. Avoid vigorous shaking, which can foam or damage fragile peptides.</li>
<li>Label the vial with the compound, date mixed, water volume and resulting concentration.</li>
<li>Solutions should be clear. Cloudiness, particles or discoloration are signs to set the vial aside.</li></ul>
<p>Use the Peptide Calculator to run the numbers before you mix, and double-check them against the label.</p>` },
  { id: "syringes", title: "Syringe units explained", icon: "syringe", body: `
<p>Insulin syringes sold in the U.S. are almost always <b>U-100</b>: they are marked so that <b>100 units = 1 mL</b>. One unit is therefore 0.01 mL.</p>
<ul><li><b>30-unit</b> syringe = 0.3 mL total, often with half-unit marks.</li>
<li><b>50-unit</b> syringe = 0.5 mL, usually 1-unit marks.</li>
<li><b>100-unit</b> syringe = 1 mL, usually 2-unit marks.</li></ul>
<h3>"Units" on the syringe are volume, not dose</h3>
<p>The units printed on a syringe measure liquid volume. They are not the same as International Units (IU) of a substance, and they do not tell you how much peptide you are drawing. That depends entirely on concentration. At 2.5 mg/mL, 10 units (0.1 mL) holds 0.25 mg = 250 mcg. At 5 mg/mL, the same 10 units holds 500 mcg.</p>
<h3>Converting</h3>
<p class="mono">mL to draw = desired amount ÷ concentration<br>units = mL × 100<br>mcg per unit = concentration (mcg/mL) ÷ 100</p>
<p>Always confirm the calibration printed on the package (U-100 vs. U-40 or U-500). The calculator assumes U-100.</p>` },
  { id: "storage", title: "Storage", icon: "shield", body: `
<p>Storage guidance varies by compound — the supplier's or manufacturer's instructions come first. General patterns:</p>
<ul><li><b>Lyophilized powder</b> is the most stable form. Keep it cool, dry and out of light. Many suppliers recommend refrigeration, or freezing for long-term storage.</li>
<li><b>Reconstituted solutions</b> are typically kept refrigerated at 2–8 °C (36–46 °F) and protected from light. Don't freeze and refreeze reconstituted solutions — repeated freeze-thaw cycles can degrade peptides.</li>
<li><b>Bacteriostatic water</b> contains 0.9% benzyl alcohol as a preservative. Under common U.S. pharmacy practice (USP), an opened multi-dose vial is generally discarded <b>28 days</b> after first puncture unless the manufacturer says otherwise.</li>
<li>Keep vials upright and away from heat sources, car dashboards and direct sun. Use the Vials tab to track mix dates and remaining doses.</li></ul>` },
  { id: "coa", title: "Reading a COA", icon: "log", body: `
<p>A <b>Certificate of Analysis (COA)</b> is a lab report on a specific production batch. What to check:</p>
<ul><li><b>Lot / batch number</b> matches the number printed on your vial. A COA for another lot tells you nothing about yours.</li>
<li><b>Testing lab</b>: ideally an independent third party you can identify and contact. Many labs let you verify a report by ID on their website.</li>
<li><b>Test date</b>: recent and plausible for the batch.</li>
<li><b>Identity</b>: usually confirmed by mass spectrometry (MS). The measured mass should match the compound's expected molecular weight.</li>
<li><b>Purity</b>: usually by HPLC, reported as a percentage. Purity shows what fraction of the material is the target peptide. It does not show how much is in the vial.</li>
<li><b>Content / quantity</b>: a net peptide content or quantity test shows whether a "10 mg" vial really holds about 10 mg.</li>
<li><b>Contaminants</b>: endotoxin, sterility, heavy metals and residual solvents testing, if offered, add more confidence.</li></ul>
<p>Be wary of COAs with no lab name, blurred or cropped details, mismatched fonts, or the same report reused across many products.</p>` },
  { id: "redflags", title: "Red flags", icon: "info", body: `
<ul><li>No COA, or a generic COA that doesn't match your lot number.</li>
<li>Prices far below everyone else's.</li>
<li>Medical or treatment claims, "for human use" marketing, or dosing advice from a seller.</li>
<li>Pressure tactics, countdown "deals," or refusal to answer basic questions.</li>
<li>No physical address, no working contact, or payment only through untraceable methods with no recourse.</li>
<li>Vials that arrive cracked, unlabeled, discolored, with liquid in a "powder" vial, or with broken seals.</li>
<li>Reconstituted solution that is cloudy or has particles.</li>
<li>Labels with misspellings or missing lot numbers and dates.</li></ul>` },
  { id: "units", title: "mg vs mcg vs IU", icon: "calc", body: `
<ul><li><b>1 mg = 1,000 mcg.</b> 250 mcg = 0.25 mg.</li>
<li><b>IU (International Units)</b> measure biological activity and are defined separately for each substance. There is no universal IU↔mg conversion. Use IU mode only when the vial is labeled in IU.</li>
<li><b>mL</b> is volume. On a U-100 syringe, 1 mL = 100 units.</li></ul>` },
];
export const DISCLAIMER = "For research and educational purposes only. Not medical advice. American Peptides does not recommend doses or uses — all values are your own inputs.";
