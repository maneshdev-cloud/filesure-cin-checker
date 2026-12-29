# Architecture, Feature & Engineering Decisions

Written in first-person project reasoning to explain both **what we chose** and **what we deliberately rejected** within the 3-hour core scope.

---

## 1. Browser-Only Vanilla HTML + CSS + ES Modules (`index.html`, `styles.css`, `src/*.js`)
- **Decision:** Build the entire checker in dependency-free browser ES Modules with zero bundler and zero backend/database, tested via Node's built-in `node:test` runner (`npm test`).
- **Rejected Options:**
  - *React + Vite + TypeScript SPA:* Adds build config, `node_modules` bloat, and indirection for a single public explainer page, making live edits slower during walkthrough interviews.
  - *Backend proxy / MCA scraper:* Explicitly prohibited by brief ("no backend, no database, browser only") and introduces fragile external rate limits/CAPTCHA failures on live demos.
- **Why this fits:** Anyone can clone and open locally or deploy on GitHub Pages / Vercel cleanly in seconds, and pure modules (`src/codes.js`, `src/cin.js`) remain simple to inspect or extend live.

## 2. Rejecting Extra Surrounding Words (`CIN: L17110...`) Instead of Silent Regex Extraction
- **Decision:** Strip outer whitespace, inner spaces, line breaks, and hyphens during cleaning, then explicitly reject inputs that include surrounding prose words, multiple separated tokens exceeding a code, or punctuation like `:`, `,`, `(`, `)`, `/`.
- **Rejected Option:** Using `raw.match(/[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}/)` silently to pluck a CIN out of a paragraph.
- **Why safer:** Silent extraction can mask copying errors or make a user think the whole pasted block was verified. Instead, showing a dedicated `extra_words` error asks the user to paste **only** the CIN or LLPIN from their document (preventing confusing `"32 characters instead of 21"` errors).

## 3. Earliest Incorporation Year Cutoff (`1850`)
- **Decision:** Accept 4-digit years in `[1850, currentYear]`, returning `implausible_year` with an explicit rule explanation outside that window.
- **Rejected Option:** Setting cutoff at `1956` (Companies Act, 1956) or `1900`.
- **Why:** Real publicly listed Indian companies incorporated in the 1860s carry active MCA CINs today (e.g., *Bombay Burmah Trading Corporation Ltd*, `L99999MH1863PLC000002`), and India's first corporate registration law was **The Joint Stock Companies Act, 1850**. A `1956` or `1900` limit would falsely reject valid legacy Indian CINs.

## 4. Showing Verified Industry Code Without Guessing NIC Labels
- **Decision:** Display Characters 2–6 strictly as the 5-digit numeric NIC code with plain-English explanation of what it identifies.
- **Rejected Option:** Bundling an unverified 5-digit NIC-2008 map and claiming exact sector names for every number.
- **Why:** CINs created before 2008–2009 embed NIC-2004 codes whose meanings diverge from NIC-2008; showing unverified labels risks giving wrong business descriptions to first-time users.

## 5. Chosen "Extra Usefulness" Scope vs. Rejected Extras
- **Chosen Features (High Clarity, Low Bug Surface):**
  1. **Interactive 6-Part Visual Anatomy Strip:** Color-coded chips (`Listing`, `Industry`, `State`, `Year`, `Type`, `Reg No`) linked bidirectionally with explanation cards (clicking/focusing highlights the matching breakdown; errors highlight the broken slot in red with an explicit icon).
  2. **Copy-Ready Plain-English Summary:** One-click button copying the cleaned CIN, all 6 decoded parts, and the mandatory format-limit disclaimer.
  3. **3 Guided Examples:** `Try a valid CIN`, `Try an LLPIN`, and `Try a broken CIN` so evaluators and beginners can test immediately.
- **Rejected Extras:**
  - *Compare two CINs side-by-side* and *LocalStorage recent history*: Deferred so the 12-step validation logic, edge cases, accessible phone UI, tests, AI steering records, and live walkthrough stay rock-solid within scope.
