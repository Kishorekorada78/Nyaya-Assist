# Nyaya Assist local verification

19 December 2026 · Windows · base commit ea20306 with local changes

## Result

Running at http://127.0.0.1:8086/ with the project PostgreSQL 19 cluster on 55432. The legal database was created from PDFs and OCR without a database dump. PostgreSQL reported pgvector 1.0.0, 555 distinct documents, 13,070 legal records and 15,048 nonzero vectors of dimension 384. The app reported indexReady=true. The database contains 6 central sources, 256 Andhra Pradesh documents and 293 Telangana documents.

## Changes and evidence

- Built pgvector from pinned upstream commit 5ffa949c3f286ec8fe3b37ec4c17dd24d2522afc with MSYS2 UCRT64 GCC and PostgreSQL 19 headers. Extension files are under %LOCALAPPDATA%\NyayaAssist\pgvector. Only the project database was configured. Setup now includes setup-vector.ps1, the missing legal schema and rebuild-legal.ps1.
- Recovered six central PDFs, 549 selected state PDFs and two OCR models. Five India Code downloads differed from the old byte hashes. Repeated downloads had equal text and rendered pages at the tested resolution. Recorded the new digests and page fingerprints in legal/state-revisions.json. This verifies consistency of current downloads, not equivalence with old unavailable copies. The historical CSV retains the old checksums. The active manifest contains the current hashes.
- Added checks for document coverage and working tables. With no legal tables the app reported indexReady=false and /api/laws returned 503. With the rebuilt database the same route returned 555 documents and BNSS-179 returned 200. Chrome opened COI-21A at PDF page 42 at 375 px width.
- Updated English, Telugu and Roman Telugu emergency patterns and negation handling. Both preview and chat use the same logic. Confirmed "Someone is attacking me right now" returns safety and "I am not in immediate danger" no longer triggers safety. These are regression checks. Phrase matching can still miss untested language.
- Replaced hardcoded JDK and Maven build paths with discovery and added NYAYA_PG_BIN. The packaged Docker launcher remains a separate legacy path and was not exercised.
- Added independent account tests and fixed the outdated MCP tool inventory assertion. The first full rebuild committed the database and then failed its final check because the test expected four tools. The current server has five, including verified_rule. The corrected final suite passed separately on the same database.

## Test results

| Check | Observed |
|---|---|
| Maven package, TypeScript, Vite, pip check | Passed |
| Database record IDs and hashes | 13,070 matched, no zero vectors |
| MCP search | 33/33, both state filters, sampled real and fabricated citation checks passed |
| Verified extracts | 40/40 PDF citations, 40/40 rule patterns, 38/40 literal keyword sets, refusal to guarantee results passed |
| Emergency regression | 13/13 |
| Account and cited chat | Registration, duplicate email, rejection, history, ownership, reset, revocation, deletion, logout and guest privacy passed |
| Live English | BNSS-179 generated a cited reply and preview pointed to page 55 |
| Live Telugu and Roman Telugu | Article 21A returned Telugu and transliterated answers citing COI-21A |
| Chrome forms and voice | Five edited PDFs, Telugu complaint, synthetic English voice in chat and drafts, redirect passed |
| Mobile directory and access | 61 district searches, geolocation success and fallback, three roles, audit, validation and rate limits passed on isolated local test port |
| Provider simulation | Mock consent, history isolation, concurrent requests and local fallback passed |

The original keyword checks expect “another person” and “except”. The source text uses “some other person” and “other than” respectively. The two mismatches were BNS-319 and BNSS-180. Original answer keys were preserved. The 40-question check used a temporary copy with the result path redirected to .venv/mc2-results.json to preserve historical results.

## Reproduce

Run .\start.ps1 from C:\NayaAssist when the app is stopped. For an intentional index rebuild, stop the app and run .\rebuild-legal.ps1 before startup. Keep the project database, extension folder and source cache. See README.md for prerequisites.

From a second PowerShell terminal with the app running, use the following commands. The role and quota tests should run on an isolated test instance to avoid consuming live request quotas.

```powershell
. .\database.ps1
node verify.mjs --accounts-only
node verify.mjs
.\.venv\Scripts\python.exe -X utf8 tools/test_retrieval.py
.\.venv\Scripts\python.exe -X utf8 evaluation/flows.py
javac -encoding UTF-8 -cp backend/target/classes -d .venv/check evaluation/SafetyTest.java
java -cp "backend/target/classes;.venv/check" nyaya.SafetyTest
```

These checks demonstrate local software behavior. They do not establish legal accuracy, currency of amendments or complete coverage. Live Gemini, a physical microphone, Telugu speech recognition, a clean second PC and production load were not tested. Independent review of OCR and generated legal answers is still needed before public reliance.
