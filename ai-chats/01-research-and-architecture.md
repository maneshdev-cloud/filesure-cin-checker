# Session 1 — Authoritative Research & Stack Selection

## Human Prompt Summary
- Request: Review the FileSure CIN Checker brief and **choose the best stack and feature scope** (`"CHOOSE THE BEST"`) under strict browser-only, plain-English, high-accuracy rules.

## Key Steering & Verification Exchanges
1. **Verified MCA Structure & Limits**
   - Confirmed 21-character CIN layout: `[1 Listing L/U] + [5 NIC digits] + [2 State letters] + [4 Year digits] + [3 Company Type letters] + [6 RoC serial digits]`.
   - Confirmed LLPIN format `AAA-1234` (`3 letters + 4 digits`).
   - Verified there is **no checksum digit** in Indian CINs or LLPINs — meaning format checking can validate syntax and reference codes, never prove company existence.
2. **Boundary Research Corrections**
   - Established incorporation year range `[1850 .. currentYear]` backed by the Indian Joint Stock Companies Act era (verified against real 1863 listed CIN `L99999MH1863PLC000002`).
   - Kept 5-digit NIC industry codes un-guessed rather than printing incomplete or stale sector approximations.
   - Included all 36 primary state/UT codes plus transitional and legacy prefixes (`LA`, `TG`, `OD`, `UR`, `UA`, `BH`, `ME`, `MI`) and merged-UT notes (`DD`, `DN`).
3. **Architecture Chosen (Recorded in `DECISIONS.md`)**
   - Vanilla HTML + CSS + native ES Modules (`src/codes.js`, `src/cin.js`, `src/app.js`) with Node's built-in `node:test` runner (`npm test`).
   - Rejected React/Vite/Tailwind build complexity because zero runtime dependencies speed up loading, auditing, and static deployment with zero configuration drift.
4. **High-Signal Scope Chosen**
   - Core 4 plain-English answers (input normalization diff, CIN vs LLPIN vs invalid verdict, 6-part breakdown + story, exact failing position + next action) + Interactive 6-Part Anatomy Strip + Copy-Ready Plain-English Summary + 3 Guided Examples (`Try a valid CIN`, `Try an LLPIN`, `Try a broken CIN`) + prominent Format Limit Notice.
