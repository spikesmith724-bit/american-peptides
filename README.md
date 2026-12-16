# American Peptides

Mobile-first PWA: reconstitution calculator, vial vault, dose tracker, schedule, stack planner, peptide library, research tool, order builder, vendor directory, Learn hub and the Liberty built-in guide.

For research and educational purposes only. Not medical advice.

## Structure
- `index.html`, `css/app.css`: shell and styles
- `js/`: ES module source (views, content, assistant)
- `assets/app.js`: bundled build (esbuild IIFE) that the page loads. Rebuild after editing `js/`:
  `npx esbuild js/app.js --bundle --format=iife --target=es2020,safari14 --minify --outfile=assets/app.js`
- `vendors.json`: vendor directory data (example placeholders; edit freely)
- `js/content/library.js`: Peptide Library data
- `js/assistant/`: Liberty guide knowledge base + engine (set `CONFIG.provider = "remote"` and `CONFIG.endpoint` to route to a server AI later)
- `sw.js`: offline cache. Bump `VERSION` on each deploy.
