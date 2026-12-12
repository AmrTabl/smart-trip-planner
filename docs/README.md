# Required evidence (generate these before submitting)

1. `axe-report.json` (or screenshot): run `npm run build && npm run preview`, then
   `npx @axe-core/cli http://localhost:4173 --save docs/axe-report.json`
   Fix anything critical/serious (also check the open modals manually with the axe DevTools extension).
2. `profiler-500-cards.png`: seed 500+ cards, record a typing/drag session in React Profiler or
   Chrome Performance, and save the screenshot/export here. Then finish `performance-analysis.md`
   with YOUR real numbers (150–250 words).
3. `build-output.png`: screenshot of `npm run build` showing the separate
   `ActivityDetailModal-*.js` and `ConflictModal-*.js` chunks.
