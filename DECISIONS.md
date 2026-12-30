# Architecture, Feature & Engineering Decisions

Written in first-person project reasoning to explain both **what we chose** and **what we deliberately rejected** across the core MVP and second-pass elevation.

---

## 1. Browser-Only Vanilla HTML + CSS + ES Modules (`index.html`, `styles.css`, `src/*.js`)
- **Decision:** Build the entire checker in dependency-free browser ES Modules with zero bundler and zero backend/database, tested via Node's built-in `node:test` runner (`npm test`).
- **Rejected Options:**
  - *React + Vite + TypeScript SPA:* Adds build config, `node_modules` bloat, and indirection for a single public explainer page, making live edits slower during walkthrough interviews.
  - *Backend proxy / MCA scraper:* Explicitly prohibited by brief ("no backend, no database, browser only") and introduces fragile external rate limits/CAPTCHA failures on live demos.
- **Why this fits:** Anyone can clone and open locally or deploy on GitHub Pages / Vercel cleanly in seconds, and pure modules (`src/codes.js`, `src/cin.js`) remain simple to inspect or extend live.

## 2. Rejecting Extra Surrounding Words (`CIN: L17110...`) Instead of Silent Regex Extraction
- **Decision:** Strip outer whitespace, inner spaces, line breaks, and hyphens/typographic dashes during cleaning, then explicitly reject inputs that include surrounding prose words, multiple separated tokens exceeding a code, or punctuation like `:`, `,`, `(`, `)`, `/`.
- **Rejected Option:** Using `raw.match(/[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}/)` silently to pluck a CIN out of a paragraph.
- **Why safer:** Silent extraction can mask copying errors or make a user think the whole pasted block was checked. Instead, showing a dedicated `extra_words` error asks the user to paste **only** the CIN or LLPIN from their document (preventing confusing `"32 characters instead of 21"` errors).

## 3. Earliest Incorporation Year Cutoff (`1850`)
- **Decision:** Accept 4-digit years in `[1850, currentYear]`, returning `implausible_year` with an explicit rule explanation outside that window.
- **Rejected Option:** Setting cutoff at `1956` (Companies Act, 1956) or `1900`.
- **Why:** Real publicly listed Indian companies incorporated in the 1860s carry active MCA CINs today (e.g., *Bombay Burmah Trading Corporation Ltd*, `L99999MH1863PLC000002`), and India's first corporate registration law was **The Joint Stock Companies Act, 1850**. A `1956` or `1900` limit would falsely reject valid legacy Indian CINs.

## 4. Showing the 5-Digit Industry Code Without Guessing NIC Labels
- **Decision:** Display Characters 2–6 strictly as the 5-digit numeric NIC code with plain-English explanation noting that NIC revisions shifted across `NIC-1987`, `NIC-1998`, `NIC-2004`, and `NIC-2008`.
- **Rejected Option:** Bundling an unverified 5-digit NIC-2008 map and claiming exact sector names for every number.
- **Why:** Guessing sector names without knowing the incorporation era's NIC revision would misclassify older companies (for example, `17` mapped differently between earlier textile classifications and `NIC-2008` paper manufacturing).

## 5. High-Signal Functional Extras & Deliberate Rejections
- **Implemented After Securing Core + Tests:**
  1. **Bidirectional Interactive 6-Part Visual Anatomy Strip (plus 2-Part LLPIN Strip):** Color-coded chips with text/icon cues linked bidirectionally with the 6 explanation cards; defective segments highlight exact failing positions.
  2. **21-Character Wrong-Length Alignment Preview:** Visually aligns near-length typos (`8–26` chars) against the 6 expected groups so missing digits (`01978_`) or overflow characters jump out immediately.
  3. **Left-to-Right Multi-Issue Detection + Confusable Typo Questions:** Main banner stops at the first left-to-right rule failure while listing downstream defects and only suggesting 1-letter typos (`TM` -> `TN?`, `PLG` -> `PLC?`) via OCR confusable filtering framed strictly as unconfirmed questions.
  4. **Side-by-Side Comparison Tab (`Check single value` | `Compare two values`):** Cleanly separated tab letting reviewers compare certificate vs invoice CINs across all 6 parts with character-level diff highlights and copyable comparison reports.
  5. **Client-Only URL Fragment Sharing (`#cin=...` / `#a=...&b=...`) & Searchable Code Directory (`<details>`):** Opt-in URL hash sharing never hits HTTP logs, and the collapsed reference table lets users filter all 44 state prefixes and 13 company types without cluttering the page.
  6. **Copy-Ready Plain-English Summaries & Guided Examples.**
- **Still Deliberately Rejected:**
  - *LocalStorage recent history:* Avoided persisting user-checked identifiers to disk/browser storage to preserve strict zero-persistence privacy.
