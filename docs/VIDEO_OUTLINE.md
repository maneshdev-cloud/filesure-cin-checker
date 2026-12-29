# Walkthrough Video Outline (5–10 Minutes)

> **Recording rules from the brief:** Record in your **own voice** with **your screen + face** visible (Loom / OBS / camera). Use these bullets only as a quick reminder so you sound natural—do **not** read from a word-for-word script, and do **not** use AI voice or AI avatars.

## 1. Live Demo on the Public URL (~1.5–2 min)
- Open the live public URL cleanly (desktop width; optionally resize briefly to mobile width).
- Point out that everything runs directly in the browser with no login or backend upload.
- Paste a messy valid CIN with spaces, hyphens, and lowercase (e.g. `  l17110 mh 1973-plc 019786  `):
  - Show **Value you pasted** vs **Cleaned value used for checking** (Question 1).
  - Show the green **Valid 21-character company CIN** verdict and 1-sentence story (Question 2 & 3).
  - Click one of the segments in the **6-part Visual Anatomy Strip** to show how each segment links to its card.
  - Click **Copy plain-English summary** to show ready-to-paste output.
  - Scroll/point to the yellow **Format check limit** banner: format validity does not prove the company exists.
- Click **Try an LLPIN** (`AAA-1234`): explain why the 7-character LLPIN format is recognized separately without forcing 6-part CIN rules.
- Click **Try a broken CIN** (`L17110MH197OPLC019786`) or paste `"CIN: L17110MH1973PLC019786"`:
  - Show how character 12 highlights **`O` vs `0`** cleanly and tells the user what to verify on the document (Question 4).

## 2. How I Steered the AI & Verified MCA Rules (~2 min)
- Mention reading `RESEARCH_NOTES.md` and `DECISIONS.md` before coding UI.
- Highlight key pitfalls prevented during review:
  - CINs have **no mathematical check digit**, so honest UI must warn against pretending to verify company existence.
  - Incorporation year floor verified at `1850` using real historical registrations like `L99999MH1863PLC000002` (rather than guessing `1956` and falsely rejecting 19th-century Indian companies).
  - Legacy/transitional state codes (`LA`, `TG`, `OD`, `UR`, `DD`/`DN`) included transparently with notes instead of silent rejection.
  - Show a real edge-case bug caught during testing (`"Firm AAA-1234"` hitting a confusing `wrong length: 11` error before tightening word/LLPIN detection and Unicode en-dash cleanup).

## 3. Code Structure & Architecture (~1.5 min)
- Briefly open the repository structure:
  - `src/codes.js`: Pure MCA lookup tables (states, company types, examples).
  - `src/cin.js`: Pure, DOM-free cleaning, 12-step validation, and plain-English decoder (`zero` DOM dependency so it runs identically in Node and the browser).
  - `src/app.js`, `index.html`, `styles.css`: Vanilla ES modules with zero build step and zero runtime packages.
- Explain why Vanilla JS + `node:test` beat a heavy framework for a static transparency-first compliance tool.

## 4. Automated Tests & Honest Limitations (~1 min)
- Run `npm test` live in terminal showing all boundary, cleaning, ordering, and error-diagnostic tests passing.
- Summarize what the app **cannot** do honestly:
  - Does not call MCA live registries or prove a company is active/authentic.
  - Does not look up exact NIC-2004/2008 industry sector labels (keeps the 5-digit industry code accurately without guessing).
  - Always match the CIN against the original source document.
