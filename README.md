# FileSure CIN Checker

[![Tests & Deploy Check](https://github.com/maneshdev-cloud/filesure-cin-checker/actions/workflows/ci.yml/badge.svg)](https://github.com/maneshdev-cloud/filesure-cin-checker/actions/workflows/ci.yml)

**Live public app:** https://filesure-cin-checker-wheat.vercel.app  
**Public GitHub repository:** https://github.com/maneshdev-cloud/filesure-cin-checker

A zero-dependency, 100% browser-only checker, plain-English decoder, and side-by-side comparator for Indian 21-character **Corporate Identity Numbers (CIN)** and 7-character **Limited Liability Partnership Identification Numbers (LLPIN)**. Built in Vanilla HTML5, CSS3, and ES2022+ Modules without frameworks, build tools, backend servers, or persistent client storage.

> **Important Format Limit:** Format checking verifies character structure and researched code tables only. Because Indian CINs and LLPINs contain **no mathematical checksum digit**, a valid format **cannot prove** that a company exists, is active, or belongs to a named entity. Always cross-check against the source document or official MCA Master Data.

---

## Table of Contents

- [1. Purpose & Design Goals](#1-purpose--design-goals)
- [2. Implemented Features](#2-implemented-features)
- [3. Technology Stack & Configurations](#3-technology-stack--configurations)
- [4. Directory Structure](#4-directory-structure)
- [5. Architecture & Workflows](#5-architecture--workflows)
- [6. Module & Important File Reference](#6-module--important-file-reference)
- [7. Human–AI Steering & `ai-chats/` Documentation](#7-humanai-steering--ai-chats-documentation)
- [8. Local Setup, Execution & Testing](#8-local-setup-execution--testing)
- [9. Deployment & CI Pipeline](#9-deployment--ci-pipeline)
- [10. Current Implementation Status & Known Limitations](#10-current-implementation-status--known-limitations)

---

## 1. Purpose & Design Goals

Many invoices, GST/KYC forms, vendor onboarding packets, and statutory certificates display an opaque 21-character CIN (such as `L17110MH1973PLC019786`) or a 7-character LLPIN (`AAA-1234`). Typical form validators reject spacing, lowercase letters, or hyphens and return an unhelpful `"Invalid format"` error.

**FileSure CIN Checker** solves that for non-technical users with five guardrails:
1. **Zero-server privacy:** Everything executes locally inside browser memory; no input, URL query parameter, or LocalStorage history is ever sent to a server or written to browser storage (`#cin=...` and `#a=...&b=...` hashes are purely client-side).
2. **Visible input normalization:** Spaces, tabs, line breaks, ASCII hyphens (`-`), and typographic Unicode dashes (`\u2010`–`\u2015`, `\u2212`) are cleaned for validation while visibly echoing `Value you pasted` next to `Cleaned value used for checking` whenever changes occur.
3. **Identifier type separation:** Detects 7-character LLPINs (`AAA-1234`) before applying 21-character CIN length rules so LLP partnerships receive accurate guidance instead of false length errors.
4. **Actionable diagnostics in strict order:** Stops at the earliest left-to-right rule failure while surfacing downstream defects, visual lookalike hints (`O` vs. `0`, `I`/`L` vs. `1`), alignment previews for wrong-length strings, and unconfirmed OCR typo suggestions framed strictly as questions.
5. **No fabricated certainty:** Displays the 5-digit NIC code verbatim rather than guessing industry names across historical NIC revisions (`NIC-1987`, `NIC-1998`, `NIC-2004`, `NIC-2008`), distinguishes verified statutory sources from secondary guides in [RESEARCH_NOTES.md](./RESEARCH_NOTES.md), and renders a persistent **Format check limit** banner on every valid or compared result.

---

## 2. Implemented Features

### Single Identifier Mode (`Check single value`)
- **Empty & onboarding guidance:** Displays `"Paste a CIN or LLPIN to begin. Spaces, hyphens, and lowercase letters are fine."` on empty single-mode load and when submitting empty/whitespace input, along with quick overview bullets.
- **Guided one-click examples (`GUIDED_EXAMPLES`):**
  - `Try a valid CIN` (`L17110MH1973PLC019786`)
  - `Try an LLPIN` (`AAA-1234`)
  - `Try a broken CIN` (`L17110MH197OPLC019786` — letter `O` instead of `0`)
- **12-step left-to-right validator & plain-English decoder:**
  - Produces a narrative verdict sentence (`summaryStory`), **Visual 6-Part Anatomy Strip** (`Listing`, `Industry`, `State`, `Year`, `Type`, `Reg. no.`), and 6 synced explanation cards that toggle selection bidirectionally on click or keyboard (`Enter`/`Space`).
  - Preserves 6-digit RoC registration serials verbatim including leading zeros (e.g., `019786`, `000123`, `000002`).
  - Accepts historical incorporation years back to `1850` (grounded in *The Joint Stock Companies Act, 1850* and active 1860s listed registrations like `L99999MH1863PLC000002`) up to the current calendar year.
- **Interactive diagnostics on invalid inputs:**
  - **Prose / surrounding punctuation rejection (`extra_words`):** Detects label words (`CIN`, `LLPIN`, `REG`, `COMPANY`, etc.), disallowed punctuation (`:`, `(`, `.`), multi-word prose, and extra tokens around valid IDs (such as `"Firm AAA-1234"`) rather than failing silently or miscounting length.
  - **21-character alignment guide (`getLengthAlignment`):** For near-length inputs (`8–26` cleaned chars), aligns typed characters against all 6 expected CIN segments, highlighting missing slots with `_` or trailing `+N EXTRA` overflow characters.
  - **Multi-defect error attribution:** Stops primary reporting at the first failing segment (`Listing` -> `Industry` -> `State` -> `Year` -> `Company Type` -> `Reg. no.`), highlights all failing characters in the anatomy strip, and lists downstream issues under `"Also noticed further along in this input"`.
  - **Question-only close-code hints (`findCloseCodeMatches`):** Uses `CONFUSABLE_LETTERS` visual similarity filtering (`M`/`N`, `C`/`G`, `S`/`Z`, etc.) so confusable 1-letter typos (e.g., `TM` -> `TN (Tamil Nadu)?`) and unique 3-char company type typos (`PLG` -> `PLC?`) appear strictly as unconfirmed verification prompts while arbitrary non-confusable strings (`ZZ`) produce no guess.

### Side-by-Side Comparison Mode (`Compare two values`)
- Accessible tab bar (`#tab-single`, `#tab-compare`) with independent input fields (`Value A` and `Value B`), live character counter (`A: <n> · B: <m> chars`), `Swap` button, `Clear both` button, and two preset samples:
  - `Try close difference (PLC vs PTC)` (`L17110MH1973PLC019786` vs `U17110MH1973PTC019786`)
  - `Try messy vs clean match` (`  l17110 mh 1973-plc 019786  ` vs `L17110MH1973PLC019786`)
- Classifies pairs cleanly as `identical`, `partial_diff` (with per-character diff highlighting across all 6 CIN segments or 2 LLPIN segments), `different_types` (CIN vs LLPIN mismatch), or `incomplete_or_invalid`.

### UX, Accessibility & Reference Explorer
- **Clipboard & share controls:** `Paste` button with manual shortcut fallback (`Ctrl+V`/`Cmd+V`), `Clear`, `Copy plain-English summary` (using `navigator.clipboard.writeText` with hidden `<textarea>` `execCommand` fallback), and `Copy share link` writing opt-in `#cin=` or `#a=&b=` URL fragments.
- **Keyboard shortcuts:** `/` focuses the active input field outside text boxes; `Esc` clears single-mode input.
- **Collapsible Reference Drawer (`<details class="reference-card">`):** Summarizes the 6 CIN segments + LLPIN structure and embeds a live search box (`#code-search-input`) filtering all **44** State/UT prefixes and **13** Company Type entries in `src/codes.js`.
- **Responsive XSS-safe UI:** All dynamic DOM nodes are populated strictly through `textContent` and `createTextNode` (zero `innerHTML` sinks) and adapt cleanly across desktop (`<=940px` container), tablet (`<=780px` 2-column cards + stacked compare rows with `Value A`/`Value B` micro-labels), and narrow mobile (`<=580px` single-column layout).

---

## 3. Technology Stack & Configurations

| Layer | Choice | Details & Rationale |
|---|---|---|
| **Markup & Styling** | HTML5 + CSS3 | Semantic landmarks, ARIA `tablist`/`live` regions, CSS custom properties (`styles.css` lines `1–55`), responsive breakpoints at `@media (max-width: 780px)` and `@media (max-width: 580px)`. |
| **Client Logic** | Vanilla JavaScript ES Modules | ES2022+ (`"type": "module"` in `package.json`), pure validation core (`src/cin.js`) separated cleanly from DOM controller (`src/app.js`) and static tables (`src/codes.js`). |
| **Dependencies** | **Zero runtime / dev packages** | `package.json` contains no `dependencies` or `devDependencies` (`node_modules/` is unnecessary). |
| **Test Runner** | Node.js Built-in (`node:test`) | Uses `node:test` and `node:assert/strict` on Node `>=20.0.0` via `"test": "node --test tests/*.test.js"`. |
| **Local Dev Server** | Any static HTTP server | `"serve": "npx --yes serve ."` in `package.json`, or `python -m http.server`. |
| **CI Workflow** | GitHub Actions (`ci.yml`) | Runs on every `push` and `pull_request` to `main` on `ubuntu-latest` with Node `22`: syntax-checks `src/*.js` and runs `npm test`. |
| **Deployment** | Static Host (Vercel) | Zero-build static hosting; `.vercelignore` excludes docs, tests, `.github/`, `ai-chats/`, and `package.json` from the live bundle. |

### Configuration Files Inspected
- **`package.json`**: Configures `"type": "module"`, `"engines": { "node": ">=20.0.0" }`, `"test": "node --test tests/*.test.js"`, and `"serve": "npx --yes serve ."`.
- **`.github/workflows/ci.yml`**: Executes `node --check src/codes.js`, `node --check src/cin.js`, `node --check src/app.js`, and `npm test` on Node 22.
- **`.vercelignore`**: Excludes `.git`, `.github`, `tests`, `ai-chats`, `docs`, `package.json`, `README.md`, `RESEARCH_NOTES.md`, `DECISIONS.md`, and `STEERING_LOG.md` so the deployed web origin serves strictly `index.html`, `styles.css`, and `src/*.js`.
- **`.gitignore`**: Ignores `node_modules/`, `.DS_Store`, `*.log`, `playwright-screenshots/`, and `.vercel`.

---

## 4. Directory Structure

```text
filesure-cin-checker/
├── .github/
│   └── workflows/
│       └── ci.yml                               # CI: ES-module syntax check + npm test on Node 22
├── ai-chats/                                    # Conversation-only Markdown logs (User + Assistant)
│   ├── README-for-chats.md                      # Index and format rules for dated chat transcripts
│   ├── 2026-12-29-initial-brief-and-architecture.md
│   ├── 2026-12-29-next-level-upgrades-and-review.md
│   ├── 2026-12-29-walkthrough-video-and-captions.md
│   └── 2026-12-30-query-mail-updates.md
├── docs/
│   ├── SUBMISSION_NOTE_DRAFT.md                 # <600-character submission summary template
│   └── VIDEO_OUTLINE.md                         # Unscripted 5-10 min demo & code walkthrough guide
├── src/
│   ├── app.js                                   # DOM state, event listeners, renderers, hash/clipboard
│   ├── cin.js                                   # Pure cleaning, validation, alignment, diff, formatters
│   └── codes.js                                 # Lookup tables (44 states, 13 types), bounds, examples
├── tests/
│   └── cin.test.js                              # 23 unit and regression tests (node:test + assert/strict)
├── .gitignore                                   # Excludes local artifacts, .vercel metadata, and logs
├── .vercelignore                                # Restricts Vercel deployment to runtime web files only
├── DECISIONS.md                                 # Architectural choices and rejected alternatives
├── index.html                                   # Static single-page entry point and reference explorer
├── package.json                                 # ESM package metadata and test/serve scripts
├── README.md                                    # Project documentation (this file)
├── RESEARCH_NOTES.md                            # Verified primary/statutory URLs and uncertain code audit
├── STEERING_LOG.md                              # Human-AI steering record and caught regressions
└── styles.css                                   # Ledger-inspired UI styles and responsive breakpoints
```

---

## 5. Architecture & Workflows

### System & Module Architecture

```mermaid
flowchart LR
  subgraph Runtime["Deployed Static Web Bundle (filtered by .vercelignore)"]
    HTML["index.html<br/>Mode tabs, forms, reference drawer"]
    CSS["styles.css<br/>CSS tokens, 780px / 580px responsive rules"]
    APP["src/app.js<br/>UI Controller, XSS-safe DOM rendering,<br/>URL #hash state, clipboard, code search"]
    ENGINE["src/cin.js<br/>Pure Validation Engine (Zero DOM):<br/>cleanInput, validateAndDecode,<br/>getLengthAlignment, compareCins"]
    CODES["src/codes.js<br/>MIN_INCORPORATION_YEAR = 1850<br/>FORMAT_LIMIT_NOTE, LISTING_STATUS,<br/>44 STATE_CODES, 13 COMPANY_TYPES,<br/>PART_DEFINITIONS, GUIDED_EXAMPLES"]
  end

  subgraph Verification["Local Verification & GitHub Actions CI"]
    TESTS["tests/cin.test.js<br/>23 tests via node:test"]
    CI[".github/workflows/ci.yml<br/>node --check + npm test"]
  end

  HTML --> CSS
  HTML -->|"loads ES module"| APP
  APP -->|"calls pure functions"| ENGINE
  APP -->|"renders guided examples & search tags"| CODES
  ENGINE -->|"validates against lookup tables"| CODES
  TESTS -->|"imports directly without DOM"| ENGINE
  TESTS -->|"verifies constants & samples"| CODES
  CI --> TESTS
```

### 12-Step Identifier Validation & Decode Pipeline (`validateAndDecode`)

```mermaid
flowchart TD
  A["Raw User Input"] --> B["cleanInput(raw)<br/>Trim, map Unicode dashes to ASCII '-', uppercase,<br/>strip spaces/hyphens, detect prose & extra words"]
  B --> C{"Step 1:<br/>cleaned.length === 0?"}
  C -->|"Yes"| E1["invalid: empty_input<br/>'Paste a CIN or LLPIN to begin.<br/>Spaces, hyphens, and lowercase letters are fine.'"]
  C -->|"No"| D{"Step 2:<br/>hasExtraWords?"}
  D -->|"Yes"| E2["invalid: extra_words<br/>Reject surrounding labels/prose/punctuation"]
  D -->|"No"| E{"Step 3:<br/>Matches /^[A-Z]{3}\\d{4}$/?"}
  E -->|"Yes"| L1["llpin_recognized (AAA-NNNN)<br/>Render 2-part LLPIN structure card + Limit Note"]
  E -->|"No"| F{"Step 4:<br/>cleaned.length === 21?"}
  F -->|"No"| E3["invalid: wrong_length<br/>+ getLengthAlignment() bar if length in 8..26"]
  F -->|"Yes"| G["Steps 5-11: collectSegmentDefects(cleaned, year)<br/>Pos 1 (Listing) -> Pos 2-6 (NIC) -> Pos 7-8 (State)<br/>-> Pos 9-12 (Year) -> Pos 13-15 (Type) -> Pos 16-21 (Serial)"]
  G --> H{"Any defects<br/>collected?"}
  H -->|"Yes"| E4["invalid: primary defect[0] + secondaryIssues[]<br/>Highlight broken anatomy slots + O/0/I/L hints<br/>+ CONFUSABLE_LETTERS unconfirmed question hint"]
  H -->|"No"| I["Step 12: valid_cin<br/>Decode 6 parts (preserve leading zeros + verbatim NIC),<br/>plain-English story, copy/share buttons, Limit Note"]
```

---

## 6. Module & Important File Reference

| File | Key Exports / Contents | Responsibility |
|---|---|---|
| [`src/codes.js`](./src/codes.js) | `MIN_INCORPORATION_YEAR` (`1850`), `FORMAT_LIMIT_NOTE`, `LISTING_STATUS` (`L`, `U`), `STATE_CODES` (44 codes), `COMPANY_TYPES` (13 codes), `PART_DEFINITIONS`, `GUIDED_EXAMPLES` | Single source of truth for accepted codes, explicit uncertainty notes (e.g., `LA`, `TG`, `OD`, `UR`, `UA`, `BH`, `ME`, `MI`, `DD`, `DN`, `FLC`, `GOC`), and position slice metadata. |
| [`src/cin.js`](./src/cin.js) | `cleanInput`, `getLengthAlignment`, `validateAndDecode`, `compareCins`, `formatPlainEnglishSummary`, `formatComparisonSummary` | Stateless, DOM-free core engine. Handles normalization, extra-word heuristics, left-to-right defect collection, OCR confusable suggestion questions, alignment blocks, side-by-side diffs, and clipboard text formatting. |
| [`src/app.js`](./src/app.js) | `setMode`, `renderEmptyState`, `renderInputEcho`, `renderAnatomyStrip`, `renderLlpinAnatomy`, `renderLengthAlignment`, `renderPartsGrid`, `renderCompareResults`, `renderCodeExplorer`, `hydrateFromHash` | Wires DOM events, maintains UI state (`activeMode`, `selectedPartKey`, `lastSingleResult`), renders all components via safe `textContent`, handles clipboard fallback, and syncs `#cin=` / `#a=&b=` URL fragments. |
| [`index.html`](./index.html) | Header privacy pill, mode tabs, single & compare forms, `#results-region` live container, `<details>` code explorer | Accessible semantic page shell with zero external CDN fonts, scripts, or stylesheets. |
| [`styles.css`](./styles.css) | Design tokens (`:root`), ledger cards, 6-color muted slot palette, diff badges, responsive rules | Responsive mobile/desktop styles (`<=940px` container, `@media` queries at `780px` and `580px`). |
| [`tests/cin.test.js`](./tests/cin.test.js) | 23 `node:test` cases using `CURRENT_YEAR = 2026` | Verifies every validation boundary, cleaning edge case, error precedence, OCR hint rule, alignment bar, comparison diff, and copy-ready summary. |
| [`RESEARCH_NOTES.md`](./RESEARCH_NOTES.md) | 3-tier source citations & uncertain code table | Separates authoritative MCA/PIB/statutory/exchange URLs from secondary practitioner blogs and explains verified vs. uncertain vs. accept/reject rationale for every edge code. |
| [`DECISIONS.md`](./DECISIONS.md) | Architecture & feature trade-off rationale | Documents why React/Vite, backend scraping, silent regex extraction, `1956`/`1900` year cutoffs, NIC sector guessing, and `localStorage` were rejected. |
| [`STEERING_LOG.md`](./STEERING_LOG.md) | Bug catches & visual fixes ledger | Records real regressions caught during AI steering (`"Firm AAA-1234"`, Unicode dashes, `'ZZ' -> 'MZ'` guess suppression, canonical `AAA-1234` echo deduplication, mobile diff labels). |
| `docs/` ([Video Outline](./docs/VIDEO_OUTLINE.md), [Submission Draft](./docs/SUBMISSION_NOTE_DRAFT.md)) | `VIDEO_OUTLINE.md`, `SUBMISSION_NOTE_DRAFT.md` | Presenter walkthrough guide (unscripted 8-beat reference) and `<600`-char submission note template. |

---

## 7. Human–AI Steering & `ai-chats/` Documentation

Because Antigravity runs locally without hosted public share URLs, chronological conversation logs are preserved directly in [`ai-chats/README-for-chats.md`](./ai-chats/README-for-chats.md). Each file contains **strictly the conversation between the author (`User` prompts) and the AI agent (`Assistant` visible replies in chronological order)**—excluding tool call traces, source code dumps, terminal commands, scripts, shell logs, raw test outputs, and internal reasoning blocks.

| Conversation File | Topic & Message Count | How the Conversation Guided Project Decisions |
|---|---|---|
| [`2026-12-29-initial-brief-and-architecture.md`](./ai-chats/2026-12-29-initial-brief-and-architecture.md) | **Initial Brief, Architecture Choice & MVP Build** (`2` user, `5` assistant) | Introduced `filesure-cin-checker-brief (1).pdf NEW ASSIGNMENT`, captured early MCA research findings, selected Option A (`Choose Option A` — GitHub Pages or Vercel), launched the repo/live app, rejected invented checksums and `1956` cutoffs in favor of `1850`, and drove initial TDD fixes ([`STEERING_LOG.md`](./STEERING_LOG.md) Sections 1–3). |
| [`2026-12-29-next-level-upgrades-and-review.md`](./ai-chats/2026-12-29-next-level-upgrades-and-review.md) | **Next-Level Upgrades, Readiness Review & Video Guidance** (`3` user, `5` assistant) | Directed production-readiness upgrades (left-to-right multi-defect precedence, 21-char alignment strip, OCR question-only typo prompts, Compare Two Values tab, searchable reference drawer), reviewed `100%` readiness (flagging `ai-chats/` for dated logs), and outlined the 8-beat walkthrough video structure. |
| [`2026-12-29-walkthrough-video-and-captions.md`](./ai-chats/2026-12-29-walkthrough-video-and-captions.md) | **Walkthrough Screen Recording, Editing & Script-Synced Captions** (`4` user, `18` assistant) | Produced the screen recording (`filesure-screen-flow.mp4`) and timestamped script, trimmed/synced the `5m 47s` Google Drive footage to `4m 31s` (`FileSure_CIN_Checker_Final_Demo.mp4`), rendered studio script-synced captions (`FileSure_CIN_Checker_Studio_Captioned.mp4`), and kept off-repo media out of GitHub while preparing essential submission links. |
| [`2026-12-30-query-mail-updates.md`](./ai-chats/2026-12-30-query-mail-updates.md) | **Query Mail Updates, Research Verification & Documentation Audit** (`6` user, `6` assistant) | Directed official URL sourcing and uncertain-code explanations in [`RESEARCH_NOTES.md`](./RESEARCH_NOTES.md), dated `ai-chats/` transcripts, CIN/LLPIN empty-input guidance via TDD, this `README.md` audit, conversation-only `ai-chats/` cleanup (`do not push wait for my verification`), pre-push review handoff (`L4285`), repo-wide alignment (`L4427`–`L4512`), and final verification & push approval (`L4521`). |

---

## 8. Local Setup, Execution & Testing

### Prerequisites
- **Node.js 20+** (CI runs on Node `22`) for syntax validation and the automated test suite.
- Any modern browser plus a local static HTTP server (browsers restrict ES module `import`/`export` over raw `file://` URLs).

### 1. Run Locally in the Browser

```bash
git clone https://github.com/maneshdev-cloud/filesure-cin-checker.git
cd filesure-cin-checker

# Option A: Using npm script
npm run serve

# Option B: Using Python's built-in static server
python -m http.server 4173
```

Open `http://127.0.0.1:4173` (or the port printed by `serve`) in your browser. No build step or `npm install` is required.

### 2. Run Syntax Checks & Automated Tests

```bash
node --check src/codes.js && node --check src/cin.js && node --check src/app.js
npm test
```

**What `tests/cin.test.js` covers (`23` unit & regression tests):**
- Canonical listed/unlisted CINs, `OPC`/`NPL`, specialist company types (`GOI`, `SGC`, `FTC`, `GAP`, `GAT`, `ULL`, `ULT`, `FLC`, `GOC`), and leading-zero preservation (`000123`, `000002`).
- Historical `1850`–`currentYear` boundaries (`L99999MH1863PLC000002`, `1849` rejected, future years rejected).
- Standard, transitional, and legacy state codes (`TG`, `TS`, `LA`, `OD`, `OR`, `DD`, `DN`, `UR`, `UA`, `BH`, `ME`, `MI`).
- Empty/whitespace guidance (`empty_input` mentioning `CIN`, `LLPIN`, spaces, hyphens, lowercase letters), LLPIN cleaning (`AAA-1234`, `AAA1234`, `  aab 0042 `, Unicode en-dash `AAA–1234`), and surrounding-prose rejection (`"Firm AAA-1234"`, `"CIN: ..."`, `"Tata Consultancy Services"`).
- Fixed left-to-right precedence (`bad_character` before code lookup, `secondaryIssues` on multi-defect inputs), visual lookalike hints (`O` vs. `0`), OCR `CONFUSABLE_LETTERS` question prompts (`TM -> TN?`, `PLG -> PLC?`, `ZZ -> ""`), `getLengthAlignment` for 20/22-char typos, `compareCins`, and copy-ready summary strings containing `FORMAT_LIMIT_NOTE`.

---

## 9. Deployment & CI Pipeline

- **Continuous Integration ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)):** Triggers automatically on `push` and `pull_request` targeting `main`, executing `node --check src/codes.js`, `node --check src/cin.js`, `node --check src/app.js`, and `npm test` on Node `22`.
- **Production Hosting (Vercel):** Deployed directly as a static project (`framework: null`). Because [`.vercelignore`](./.vercelignore) filters out `.git`, `.github`, `tests`, `ai-chats`, `docs`, `package.json`, and root Markdown files, production deployments contain solely the browser runtime (`index.html`, `styles.css`, `src/codes.js`, `src/cin.js`, `src/app.js`).
- **Portability:** Works identically on GitHub Pages, Netlify, Cloudflare Pages, or any static file bucket by publishing the root HTML/CSS/`src/` assets with zero environment variables or build commands.

---

## 10. Current Implementation Status & Known Limitations

### Status Summary
- **Core application (`src/codes.js`, `src/cin.js`, `src/app.js`, `index.html`, `styles.css`):** Feature-complete for single-value checking, 21-char alignment diagnostics, LLPIN recognition, side-by-side comparison, searchable code directory, and `CIN` + `LLPIN` empty-state copy.
- **Automated suite (`tests/cin.test.js`):** All `23` unit and regression tests pass cleanly with zero dependencies.
- **Live deployment & repository state:** `main` is synced cleanly on GitHub and deployed to live Vercel production (`https://filesure-cin-checker-wheat.vercel.app`, serving the static runtime filtered through `.vercelignore`).

### Known Technical & Domain Limitations
1. **No live MCA portal lookup:** The app runs purely client-side and does not query official MCA V3 Master Data (`www.mca.gov.in` requires interactive browser/login access and returned `HTTP 403 Forbidden` to automated scripted checks during research).
2. **No checksum verification:** Neither CINs nor LLPINs possess an algorithmic check digit; valid syntax proves structural conformance only.
3. **Frozen incorporation-era NIC codes:** Characters 2–6 reflect whichever NIC schedule was active at incorporation (`NIC-1987`, `NIC-1998`, `NIC-2004`, `NIC-2008`), so the app prints the 5-digit number without inferring sector names.
4. **Pending verification on post-Feb-2026 RoC split codes & conflicting aliases:** `src/codes.js` accepts `44` State/UT codes (`AN`..`WB` plus transitional/legacy `BH`, `DD`, `DN`, `LA`, `ME`, `MI`, `OD`, `TG`, `UA`, `UR`) and `13` Company Types (including conflicted/unconfirmed `FLC` and `GOC` flagged in UI notes). Newly active RoC split abbreviations reported in secondary trackers following MCA's 16 Feb 2026 RoC reorganization (`DC`, `UW`, `MR`, `WR`), sub-RoC splits (`PN`, `TZ`), Ladakh alternate `LH`, and Chhattisgarh alternate `CG` currently fail validation (`unknown_state`) until verified directly against logged-in MCA Master Data ([RESEARCH_NOTES.md](./RESEARCH_NOTES.md)).
