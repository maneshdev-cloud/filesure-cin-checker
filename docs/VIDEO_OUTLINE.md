# Walkthrough Video Outline (5–10 Minutes)

> **Recording rules from the brief:** Record in your **own voice** with **your screen + face** visible (Loom / OBS / camera). Use these bullets only as a quick reminder so you sound natural—do **not** read from a word-for-word script, and do **not** use AI voice or AI avatars.

## 1. Live Demo on the Public URL (~2 min)
- Open `https://filesure-cin-checker-wheat.vercel.app` cleanly in a browser (mention zero login, zero server uploads).
- **Single-value check with messy input** (`  l17110 mh 1973-plc 019786  `):
  - Show **Value you pasted** vs **Cleaned value used for checking**.
  - Read the plain-English verdict & story; click a segment on the **6-part Visual Anatomy Strip** (or click a card below to show bidirectional highlighting).
  - Point out **Copy plain-English summary**, **Copy share link** (client-side `#cin=` hash), and the prominent yellow **Format check limit** notice.
- **LLPIN recognition** (`Try an LLPIN` -> `AAA-1234`): show the 2-part LLPIN structure card (`AAA` prefix + `1234` serial) and explain why company CIN decoding does not apply.
- **Error diagnostics & alignment helper**:
  - Click `Try a broken CIN` (`L17110MH197OPLC019786`) -> show Character 12 **`O` vs `0`** highlighted in red.
  - Paste a 20-char CIN (`L17110MH1973PLC01978`) -> show the **21-character alignment guide** highlighting `01978_` missing the 6th digit.
  - Optional quick demo: `L17110TM197OPLC019786` -> primary error (`TM` + unconfirmed question `TN (Tamil Nadu)?`) plus secondary issue flagged further right!
- **Compare two values tab:** Switch to `Compare two values` and click **Try close difference (PLC vs PTC)** -> show the 6-part ledger diff highlighting `L` vs `U` and `PLC` vs `PTC`.

## 2. How I Steered the AI & Caught Real Mistakes (~2 min)
- Explain research-first workflow (`RESEARCH_NOTES.md` and `DECISIONS.md` before building).
- Highlight concrete AI pitfalls prevented and real bugs caught:
  - No fake checksum digit; NIC industry code kept verbatim because codes changed across `NIC-1987/1998/2004/2008`; year cutoff set at `1850` (Joint Stock Companies Act, `1863` Bombay Burmah live CIN).
  - **Bug 1 (`fa1ffb7`):** Naive word guard misclassified `"Firm AAA-1234"` as `wrong_length: 11` and rejected PDF en-dashes `AAA–1234` — caught via TDD tests first.
  - **Bug 2 (`ca61dd9`):** Naive Hamming-1 typo finder suppressed `'TM'` while blindly guessing `'ZZ'` -> `'MZ (Mizoram)'` — fixed with OCR `CONFUSABLE_LETTERS` filtering.
  - **Bug 3 (`e8f5c1f`):** Canonical `AAA-1234` showed identical pasted/cleaned echo rows until caught in live Chromium screenshots.

## 3. Code Structure & Architecture (~1 min)
- Open the repo structure:
  - `src/codes.js`: Reference tables (44 State/UT prefixes, 13 company types, guided examples).
  - `src/cin.js`: Pure, DOM-free cleaning, left-to-right validator, `getLengthAlignment`, `compareCins`, and summary formatters.
  - `src/app.js`, `index.html`, `styles.css`: Vanilla ES modules with zero build step and zero runtime dependencies (`textContent` safe rendering).

## 4. Automated Tests & Honest Limitations (~1 min)
- Run `npm test` in terminal showing all **23** tests passing (plus `node --check` on `src/codes.js`, `src/cin.js`, `src/app.js`).
- Restate the honest limit clearly: **format checking cannot prove a company exists or is active — always match against the official MCA record or source document.**
