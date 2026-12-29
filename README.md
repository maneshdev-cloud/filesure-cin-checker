# FileSure CIN Checker — Plain-English CIN & LLPIN Explainer

A 100% browser-only public web tool that cleans messy copied Corporate Identification Numbers (CINs) and LLPINs, checks structure in strict order, explains valid 21-character CINs in plain English, and gives specific actionable guidance when something looks wrong.

- **Live Hosted Page:** *(Added upon Vercel / GitHub Pages deployment)*
- **Public Repository:** *(Added upon GitHub repository push)*

---

## Why This Exists
To a first-time user, a CIN like `L17110MH1973PLC019786` looks like random characters, and copy-pasting from PDFs often leaves lowercase letters, spaces, hyphens, or line breaks. A weak checker only prints `"Valid"` or `"Invalid"`. This tool answers four practical questions in plain English:
1. What did the page understand from what you pasted? (Shows original vs cleaned value)
2. Is it a **CIN**, an **LLPIN** (`AAA-1234`), or neither?
3. If it follows the CIN structure, what does each of the 6 parts mean?
4. If it fails, **which exact part failed** and **what should you check on your document**?

> **Important Scope & Honesty Limit:** Format and code-table checks **cannot prove that a company actually exists, is active, or belongs to a specific company name**. A 21-character CIN has **no checksum digit**. Always verify live existence via the official Ministry of Corporate Affairs portal (`mca.gov.in`).

---

## Architecture (Browser-Only, Zero Backend)
- `index.html` — Semantic, accessible UI (large paste field, guided examples, visual 6-part anatomy strip, plain-English result & limit note).
- `styles.css` — Responsive mobile (`390px`) & desktop layout with icon + text indicators (no color-only meaning) and clear keyboard focus rings.
- `src/codes.js` — Verified MCA State/UT table (current + legacy/merged codes) and Company Category table with source nuance notes.
- `src/cin.js` — Pure functions (`cleanInput`, `validateAndDecode`, `formatPlainEnglishSummary`) completely decoupled from DOM APIs.
- `src/app.js` — UI wiring, interactive anatomy-strip spotlighting, clipboard summary copy.
- `tests/cin.test.js` — Comprehensive test matrix covering all 17 brief scenarios + boundary/edge cases (`npm test`).
- `RESEARCH_NOTES.md`, `DECISIONS.md`, `STEERING_LOG.md`, `ai-chats/` — Verifiable research sources, decisions, real AI mistake caught/fixed, and complete AI chat records.

---

## Verification Sources (Accessed 29 December 2026)
*(Detailed breakdown in [`RESEARCH_NOTES.md`](RESEARCH_NOTES.md))*
- **CIN 6-part structure & listing flags:** MCA India CIN guidance (`mca.gov.in`), `cspratik.com`, `incorpx.io`, `razorpay.com`.
- **State / UT Jurisdiction Codes (including `LA`, `TG`/`TS`, `OD`/`OR`, `UT`/`UR`/`UA`, `DD`/`DN`, `BH`/`BR`):** MCA/ROC jurisdiction lists (`ddvat.gov.in`, `falconebiz.com`, `incorpx.io`).
- **Company Category Codes (`PLC`, `PTC`, `OPC`, `NPL`, `ULL`, `ULT`, `GOI`, `SGC`, `GOC`, `FLC`, `FTC`, `GAP`, `GAT`):** `capreetiaggarwal.com`, `taxguru.in`, `instafinancials.com`, `legalxindia.com`.
- **LLPIN (`AAA-1234`):** MCA LLP registration guides (`indiafilings.com`, `kanakkupillai.com`, `refogo.com`).
- **NIC Industry Codes (2004 vs 2008) & Historical Companies Act (`1850`):** `mospi.gov.in`, `registerkaro.in`, `taxguru.in`, `insiderbiz.in` (`L99999MH1863PLC000002`).

---

## Run Tests Locally
Requires Node.js `>= 20` (tested on `v24.13.0`, zero npm packages needed):
```bash
npm test
```
Or serve locally to open in any browser:
```bash
npx serve .
```
