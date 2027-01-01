# Raglan · next

A top-down raglan planner and generator for knitters, in a single web page.

This is the simpler version (`no-3d` branch): it leaves out the export to the 3D Knitwear Designer. The `main` branch has it.

- **My lace shirt:** a preset that holds the full planner for a lace raglan button-front shirt. It has the yoke, body and sleeve maths, a lace chart, every row written out, a row counter, and a yarn estimate with the percentage used so far.
- **Generator:** makes a raglan pullover or cardigan from someone's measurements, with any simple repeat (plain, lace, cable, colour) taken from the Swatch designer.
- **Swatch:** draw a stitch chart and see a simulated fabric.

## Files

| Path | What it is |
|---|---|
| `index.html` | The built app: one self-contained page. Open it in a browser. |
| `build.py` | Rebuilds `index.html` from `src/` (`python3 build.py`). |
| `src/planner/index.html` | The shirt planner's code (maths `Calc` between `/*CALC-START*/…/*CALC-END*/`, the Swatch model, planner/counter UI). `build.py` takes its scripts and markup from here. |
| `src/next/` | The redesigned shell (`shell2.js`: modes, design steps, sheets) and its styles. |
| `src/gen/` | The generator: `rag.js` (raglan sizing maths), `gen.js` (pattern engine), `genui.js` (designs library, Design / Pattern / Knit), `gen.css`, `gen_markup.html`. |
| `tests/test_gen.js` | `node tests/test_gen.js` checks that every generated row uses and makes the right number of stitches (should print `FAILS 0`). |

The page saves inputs in the browser. When it runs as a claude.ai artifact, the row counter, designs and every setting (`src/next/prefs.js`) are also kept in your account, so they come back when the app is reopened.
