# FileSure CIN Checker

[![Tests & Deploy Check](https://github.com/maneshdev-cloud/filesure-cin-checker/actions/workflows/ci.yml/badge.svg)](https://github.com/maneshdev-cloud/filesure-cin-checker/actions/workflows/ci.yml)

**Live public app:** https://filesure-cin-checker-wheat.vercel.app  
**GitHub repository:** https://github.com/maneshdev-cloud/filesure-cin-checker

A browser-only, plain-English checker, decoder, and side-by-side comparator for Indian 21-character **Corporate Identity Numbers (CIN)** and 7-character **LLPINs** (`AAA-1234`). Built in Vanilla HTML, CSS, and ES Modules with zero runtime dependencies and zero backend uploads.

> **Important limit:** Format checking cannot prove that a company exists or that the CIN belongs to a named company. Always match the CIN with the source document.

## Key Capabilities

1. **Visible input cleaning:** Strips whitespace, line breaks, hyphens, and typographic Unicode dashes (`–`) and uppercases letters while displaying both `Value you pasted` and `Cleaned value used for checking` when formatting changed.
2. **CIN vs LLPIN separation:** Detects 7-character LLPINs (`AAA-1234`, `aab 0042`) early with a 2-part visual card (`Series prefix` + `Serial number`) and explains why 6-part company rules do not apply.
3. **Interactive 6-part plain-English decode:**
   - Bidirectional **6-part Visual Anatomy Strip** synced with 6 explanation cards (`Listing`, `Industry`, `State`, `Year`, `Type`, `Reg. no.`).
   - One-sentence plain-English story, `Copy plain-English summary`, and privacy-safe `#cin=...` / `#a=...&b=...` hash share links (never transmitted to HTTP servers).
   - Preserves leading zeros verbatim (e.g. `019786`, `000123`) and avoids guessing NIC sector labels because code tables shifted across `NIC-1987/1998/2004/2008`.
4. **Actionable diagnostics (fixed left-to-right validation):**
   - Rejects surrounding prose labels (`"CIN: ..."`, `"Firm AAA-1234"`, `"Tata Consultancy Services"`) clearly instead of miscounting characters.
   - Displays a **21-character alignment preview** on near-length typos (`8–26` chars) so missing digits (`01978_`) or overflow characters jump out visually.
   - Enforces left-to-right segment precedence (`Listing` -> `Industry` -> `State` -> `Year` -> `Company Type` -> `Registration No`), flags downstream defects in multi-typo strings, surfaces `'O'`/`'0'` & `'I'`/`'L'`/`'1'` lookalike guidance, and offers **question-only** unconfirmed OCR typo checks (`TM` -> `TN (Tamil Nadu)?`) without auto-correcting.
5. **Compare two values mode & searchable code tables:**
   - Clean tab to compare two CINs/LLPINs side-by-side across all 6 segments with character-level diff highlights, `Swap`, and copyable diff reports.
   - Searchable reference table inside the collapsed bottom drawer covering **44** State/UT prefixes (including transitional and legacy codes such as `LA`, `TG`, `OD`, `UR`, `UA`, `BH`, `ME`, `MI` and merged `DD`/`DN`) and **13** company type codes. See [RESEARCH_NOTES.md](./RESEARCH_NOTES.md) for which rules are established by official statutory/MCA/PIB/exchange records versus secondary practitioner references.

## Project Structure

- [index.html](./index.html) — Semantic HTML entry point with mode tabs, guided examples, and collapsible reference explorer.
- [styles.css](./styles.css) — Clean responsive ledger styling (`0` horizontal overflow verified at `390px` mobile and `1280px` desktop).
- [src/codes.js](./src/codes.js) — Researched state/company-type lookup tables, year bounds (`1850`–current year), and guided examples (with uncertainty notes for edge codes).
- [src/cin.js](./src/cin.js) — Pure, DOM-free cleaning, validator, `getLengthAlignment`, `compareCins`, and clipboard summary builders.
- [src/app.js](./src/app.js) — Browser UI controller using safe `textContent` rendering and URL fragment hydration.
- [tests/cin.test.js](./tests/cin.test.js) — Zero-dependency `node:test` suite (**23** tests).
- [RESEARCH_NOTES.md](./RESEARCH_NOTES.md) — Researched CIN/LLPIN rules, full source URLs, official vs secondary source separation, and accepted/rejected rationale for every uncertain code.
- [DECISIONS.md](./DECISIONS.md) — Architectural rationale and chosen/rejected scope.
- [STEERING_LOG.md](./STEERING_LOG.md) — Documented AI steering, verified fixes, and regression commits.
- [ai-chats/](./ai-chats/README.md) — Real, unedited date-named Markdown transcripts exported directly from session logs (`transcript_full.jsonl`), preserving verbatim user messages, errors, failed tests, and disclosed export boundaries:
  - [2026-12-29-initial-brief-and-architecture.md](./ai-chats/2026-12-29-initial-brief-and-architecture.md)
  - [2026-12-29-next-level-upgrades-and-review.md](./ai-chats/2026-12-29-next-level-upgrades-and-review.md)
  - [2026-12-29-walkthrough-video-and-captions.md](./ai-chats/2026-12-29-walkthrough-video-and-captions.md)
  - [2026-12-30-query-mail-updates.md](./ai-chats/2026-12-30-query-mail-updates.md)
- [docs/VIDEO_OUTLINE.md](./docs/VIDEO_OUTLINE.md) — Bullet-point outline for recording the live walkthrough video.

## Running Locally & Testing

Requires **Node.js 20+** (verified on `Node v24.13.0`). Zero `npm install` needed:

```bash
# Syntax check ES modules + run all 23 unit/regression tests
node --check src/codes.js && node --check src/cin.js && node --check src/app.js
npm test

# Serve locally over HTTP
python -m http.server 4173
```

Open `http://127.0.0.1:4173/` in any browser.

## Known Limitations

- **No live MCA verification:** Indian CINs and LLPINs contain **no mathematical check digit**; passing format validation does not prove a company exists or belongs to a named entity.
- **No guessed NIC sector names:** Keeps 5-digit industry codes verbatim without guessing across historical NIC revisions.
- **Zero persistence:** Does not save recent checks to local storage or external servers.
