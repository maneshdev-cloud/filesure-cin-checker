# Research Notes — Indian CIN & LLPIN Structure

**Access Date for All Sources:** `29 December 2026`  
**Purpose:** Settle every format rule, code table, ambiguity, and validation boundary from Ministry of Corporate Affairs (MCA) and authoritative secondary references before finalizing application code.

---

## Research Q&A Summary

| # | Question Settled | Sources Checked (Accessed 29 Dec 2026) | Answer Found | Decision Made in Code |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Exact 6-part CIN structure & character positions | MCA Master Data guidance (`mca.gov.in` via search), `cspratik.com`, `incorpx.io`, `razorpay.com` | Strictly **21 alphanumeric characters** (`1 + 5 + 2 + 4 + 3 + 6`):<br>1: Listing (`1` char)<br>2–6: Industry (`5` digits)<br>7–8: State/UT (`2` letters)<br>9–12: Incorporation year (`4` digits)<br>13–15: Company category (`3` letters)<br>16–21: RoC registration no. (`6` digits) | Validate cleaned length `=== 21` and enforce exact letter/digit types per segment in order. |
| 2 | Accepted listing status values | `mca.gov.in` guidance, `cspratik.com`, `hono.ai` | `L` (Listed on a recognized stock exchange in India) and `U` (Unlisted company). | Accept only `L` or `U` at index 0. Reject any other letter (e.g. `X`) with a dedicated `bad_listing_status` error. |
| 3 | Official, newer & legacy State/UT codes | Complete MCA ROC jurisdiction tables (`ddvat.gov.in`, `falconebiz.com`, `incorpx.io`, `cspratik.com`) | All 36 baseline states/UTs plus key transitional/legacy/new codes:<br>• `LA` (Ladakh, newer UT)<br>• `TS` & legacy `TG` (Telangana)<br>• `OD` & legacy `OR` (Odisha)<br>• `UT` & legacy `UR` / `UA` (Uttarakhand)<br>• `BR` & alternate `BH` (Bihar)<br>• `DN` & `DD` (legacy Dadra & Nagar Haveli / Daman & Diu codes retained in existing CINs prior to UT merger)<br>• Legacy `ME` (`ML`), `MI` (`MZ`) | Include all 36 checklist codes AND verified transitional/merged codes (`LA`, `TG`, `OD`, `UR`, `UA`, `BH`, `ME`, `MI`). Keep the matched 2-letter code visible next to friendly state name and explain legacy/merged codes explicitly. Never guess unknown codes. |
| 4 | Company category codes (`13–15`) & ambiguities | MCA ROC guides (`capreetiaggarwal.com`, `taxguru.in`, `instafinancials.com`, `legalxindia.com`) | Standard settled codes: `PLC`, `PTC`, `OPC`, `NPL` (Section 8 non-profit license company), `GOI` (Central Govt company), `SGC` (State Govt company), `FTC` (private subsidiary of foreign company), `GAP` (Guarantee/Association public), `GAT` (Guarantee/Association private), `ULL` (unlimited public), `ULT` (unlimited private).<br>**Ambiguity caught:** Multiple sources (`taxguru.in`, `capreetiaggarwal.com`) define `FLC` as *Financial Lease Company (Public Limited)*, whereas other informal summaries label `FLC` as a public foreign subsidiary. `GOC` also appears in older government classifications alongside `GOI`/`SGC`. | Accept settled and documented category codes while labeling **both `FLC` and `GOC`** cautiously (never presenting an unsettled definition as absolute legal fact) and advising confirmation on MCA Master Data. |
| 5 | Should the 5-digit industry code show a guessed name or just the code? | `registerkaro.in`, `falconebiz.com`, `mospi.gov.in` (NIC 2004 vs NIC 2008) | Characters 2–6 hold a 5-digit **NIC** sub-class (`NIC 2004` for older incorporations vs `NIC 2008` for modern SPICe+ filings). Specific 5-digit codes shifted meaning across revisions (a code in 2004 can map differently in 2008). | Show the 5-digit NIC code (`e.g. 17110`) cleanly and explain it marks the primary business activity group under NIC (2004/2008 depending on registration era) **without guessing an industry name**. |
| 6 | LLPIN pattern & plain-English explanation | MCA LLP Act / FiLLiP guides (`indiafilings.com`, `kanakkupillai.com`, `refogo.com`) | **7 alphanumeric characters**: 3-letter series + hyphen + 4-digit sequence (`AAA-1234`, `AAB-1234`, or `AAA1234` once hyphens are removed). LLPs are registered separately from Companies Act entities. | Check `^[A-Z]{3}\d{4}$` immediately after cleaning spaces/hyphens (`Step 3`), **before** checking CIN length `21`. Format display cleanly as `AAA-1234` and give clear LLPIN message + `Clear` CTA. |
| 7 | Earliest & latest incorporation years | Indian Corporate Law history (`taxguru.in`, `testbook.com`, `insiderbiz.in` / BSE filings) | First statutory company registration legislation in India was **The Joint Stock Companies Act, 1850**. Real 19th-century Indian companies still carry live MCA CINs today (e.g., *Bombay Burmah Trading Corporation Ltd*: `L99999MH1863PLC000002`, incorporated `1863`). Future years (`> current year`) cannot exist yet. | Allow `[1850 .. currentYear]` (computed dynamically from `new Date().getFullYear()`, or injected in unit tests). Reject `< 1850` with an explicit explanation of the **1850 Joint Stock Companies Act** cutoff, and reject `> currentYear` as a future year. |
| 8 | Does a CIN contain a check digit / checksum? | MCA CIN specification sources above | **No check digit exists** in the 21-character MCA CIN format (`1 + 5 + 2 + 4 + 3 + 6 = 21`). | Explicitly state **no checksum rule exists**, and show a permanent **Format Limit Note**: format checking cannot prove a company exists or belongs to a named entity. |

---

## State & Union Territory Code Verification Summary
- **All 36 Brief Checklist Codes Verified:** `AN, AP, AR, AS, BR, CH, CT, DD, DL, DN, GA, GJ, HP, HR, JH, JK, KA, KL, LD, MH, ML, MN, MP, MZ, NL, OR, PB, PY, RJ, SK, TN, TR, TS, UP, UT, WB`.
- **Additional Verified Codes Added From MCA Research:**
  - `LA` -> Ladakh *(new Union Territory; historical records may also use `JK`)*
  - `TG` -> Telangana *(earlier code before standardized `TS` transition)*
  - `OD` -> Odisha *(modern code transitioning alongside historical `OR`)*
  - `UR`, `UA` -> Uttarakhand *(historical RoC/tax system codes alongside `UT`)*
  - `BH` -> Bihar *(alternate statutory code alongside `BR`)*
  - `ME`, `MI` -> Meghalaya / Mizoram *(legacy shorthand alongside `ML` / `MZ`)*
  - Merged UT note displayed transparently whenever `DD` or `DN` is decoded (historical CINs retain `DD`/`DN` despite the 2020 UT merger into Dadra and Nagar Haveli and Daman and Diu).
