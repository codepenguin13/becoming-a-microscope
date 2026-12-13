# BECOMING A MICROSCOPE TO CREATE NEW SECRETS

Process documentation of a project about personal, single-reader writing systems —
either a drawing system or another representation the writer can understand but no one else can — framed on cryptography: a system only stays personal if no one else can parse it. I imagined a world where every person carried their own character system, and ended up designing mine: verb variations drawn in the hand, then tracked through seeds of chance.

This repository archives the process work (glyph drawings, sequences, chosen forms) and the documentation site built to show it.

## What is inside

- `site/` — the process documentation website (plain HTML/CSS/JS + p5.js). Open `site/index.html` in a browser, or serve `site/` with any static server (recommended: `cd site && python3 -m http.server`). The thumbnail archive in `media/` is browsable with the arrow keys.
- `source/` — original files, untouched: `1/` (p5.js sketches, SVG "words" sets — bidirectional / distorting / hinged / light / pressing — sequence studies A/B/CHANCE, chosen forms, PSDs, PDFs), `4/` (seeded "forms" SVG exports), `5/` (`5.ai`, `5.pdf`).
- `media/` (inside `site/`) — only the SVG assets the site needs, at the paths `site/structure.js` expects.

## How to view

- Site: serve `site/` over HTTP and open it (some browsers block `file://` for local SVG subresources).
- Sketches: the pieces in `source/` are p5.js projects — open their `index.html` (e.g. `source/1/3. chosen forms/index.html`) in a browser.
- Design sources: `.psd`, `.ai`, `.pdf` files need Photoshop / Illustrator / a PDF viewer.

## Credits

- Typeface: [Encode Sans Semi Expanded](https://fonts.google.com/specimen/Encode+Sans+Semi+Expanded) (Google Fonts)
- [p5.js](https://p5js.org/) and [p5.svgkit](https://github.com/MattObject/p5.svgkit)
- All drawings, sequences, texts, and code by Soram unless noted.

## AI use disclosure

Parts of this project — notably the `site/` code (structure, styling, viewer logic) and some sketch scaffolding — were written with the help of AI coding tools. All project decisions, drawings, sequences, copy, and final edits are the author's. The AI-assisted prompt used to bootstrap the site is preserved in the project notes but deliberately excluded from this repository.

## Video

> **VIDEO PLACEHOLDER** — an unlisted video (YouTube/Vimeo) will be embedded here and in `site/index.html`. Link to be added later.
