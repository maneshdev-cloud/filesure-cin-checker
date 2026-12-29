# FileSure CIN Checker

[![CI](https://github.com/maneshdev-cloud/filesure-cin-checker/actions/workflows/ci.yml/badge.svg)](https://github.com/maneshdev-cloud/filesure-cin-checker/actions/workflows/ci.yml)

**Live public app:** https://filesure-cin-checker-wheat.vercel.app  
**GitHub repository:** https://github.com/maneshdev-cloud/filesure-cin-checker

A browser-only, plain-English checker and decoder for Indian 21-character **Corporate Identity Numbers (CIN)** and 7-character **LLPINs** (`AAA-1234`). Built with zero runtime dependencies and zero backend uploads.

> **Important limit:** Format checking cannot prove that a company exists or that the CIN belongs to a named company. Always match the CIN with the source document.

## What It Answers in Plain English

1. **What the page read from your input:** Automatically cleans leading/trailing whitespace, inner spaces, hyphens, typographic dashes, and lowercase letters—while visibly showing both `Value you pasted` and `Cleaned value used for checking` whenever anything changed.
2. **CIN vs LLPIN vs neither:** Recognizes 7-character LLPINs (such as `AAA-1234` or `aab 0042`) separately and explains why 6-part company CIN decoding does not apply to Limited Liability Partnerships.
3. **What every part means:** Produces a 1-sentence story, an **Interactive 6-Part Visual Anatomy Strip** linked to 6 plain-English cards, and a **Copy plain-English summary** button:
   - Pos 1: Listing status (`L` Listed / `U` Unlisted)
   - Pos 2–6: 5-digit NIC industry classification code (preserved verbatim without guessing sector names)
   - Pos 7–8: 2-letter State / Union Territory RoC code (includes standard + verified legacy/transitional codes such as `LA`, `TG`, `OD`, `UR`, `UA`, `BH`, `ME`, `MI`, `DD`, `DN` with transparency notes)
   - Pos 9–12: Incorporation year (`1850` through current year, supporting historical registrations such as `L99999MH1863PLC000002`)
   - Pos 13–15: Company type (`PLC`, `PTC`, `OPC`, `NPL`, `GOI`, `SGC`, `FTC`, `GAP`, `GAT`, `ULL`, `ULT`, plus cautious specialist entries `FLC` and `GOC`)
   - Pos 16–21: 6-digit RoC registration number (leading zeros preserved verbatim)
4. **If invalid, what failed and what to check next:** Follows a fixed 12-step validation precedence (empty input -> extra prose/punctuation -> LLPIN -> 21-char length -> character type per position -> listing letter -> state code -> year bounds -> company type), highlights the exact broken slot/character, and surfaces `'O'`/`'0'` and `'I'`/`'L'`/`'1'` lookalike guidance.

## Project Structure

- [index.html](./index.html) — Semantic HTML entry point with accessible form, guided examples, and CIN/LLPIN reference toggle.
- [styles.css](./styles.css) — Clean, responsive light theme with zero horizontal overflow at `390px` mobile and `1280px` desktop.
- [src/codes.js](./src/codes.js) — Verified MCA lookup tables, year bounds, and 3 guided examples.
- [src/cin.js](./src/cin.js) — Pure, DOM-free input normalization, 12-step validator, decoder, and clipboard summary formatter.
- [src/app.js](./src/app.js) — Browser event controller using safe text DOM updates (`textContent` only).
- [tests/cin.test.js](./tests/cin.test.js) — Automated Node `node:test` suite (`18` tests covering valid, edge-case, cleaning, boundary, precedence, and regression scenarios).
- [RESEARCH_NOTES.md](./RESEARCH_NOTES.md) — Verified MCA structure rules and domain research notes.
- [DECISIONS.md](./DECISIONS.md) — Architectural rationale for Vanilla ES Modules + Node native test runner.
- [STEERING_LOG.md](./STEERING_LOG.md) — Documented AI steering constraints and caught bugs fixed across commits.
- [ai-chats/](./ai-chats/README.md) — Chronological Markdown records of research, TDD, and visual audit sessions.
- [docs/VIDEO_OUTLINE.md](./docs/VIDEO_OUTLINE.md) — Bullet-point memory aid for recording the 5–10 minute walkthrough video.

## Running Locally & Testing

No install or build step is needed. Requires **Node.js 20+** (verified on `Node v24.13.0`) to run the automated test suite or serve locally:

```bash
# Run automated test suite
npm test

# Serve statically in any local HTTP server (ES modules require http:// rather than file://)
npx --yes serve .
```

Or with Python:

```bash
python -m http.server 4173
```

Then open `http://127.0.0.1:4173/` in your browser.

## Known Limitations

- **No live MCA verification:** Indian CINs and LLPINs contain **no mathematical check digit**; passing format validation does not confirm active registration or company identity.
- **No guessed NIC sector names:** Keeps the 5-digit industry code accurate rather than guessing from an unverified sector table.
- **No bulk lookup or persistence:** Intentionally scoped as a fast, zero-tracking, single-identifier checker.
