# Nyaya Assist | Legal index • 17 December 2026

[Search the local library](http://127.0.0.1:8086/?library=2#chat/sources) or [ask a question](http://127.0.0.1:8086/?library=2#chat). Spring starts the Python MCP server automatically on first use. The database contains 555 indexed documents, 13,070 retrievable records and 15,048 vectors of dimension 384. All processing is local after download. No model training was performed.

## Scope and provenance

| Source | Indexed coverage |
|---|---|
| [Constitution of India](https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf) | Edition dated 10 September 2026. Preamble, 506 numbered article entries including lettered provisions and historical omission markers, all twelve schedules and three appendices. Article 238 uses the Part VII omission page. 626 records. |
| [BNS](https://cdnbbsr.s3waas.gov.in/s3ec04322f62469c5e3c7dc3e58f5a4d1e/uploads/2024/06/2024062999-1.pdf) | Sections 1–358 |
| [BNSS](https://cdnbbsr.s3waas.gov.in/s3ec0487f7ee4fdb57bdfd52179947211b/uploads/2024/08/2024082970.pdf) | Sections 1–531 plus pages 158–249 covering both schedules and forms |
| [Consumer Protection Act 2019](https://consumeraffairs.gov.in/public/upload/files/CP%20Act%202019_1732700731.pdf) | Sections 1–107, original Gazette publication |
| [Andhra Pradesh collection](https://indiacode.gov.in/collections/42473c6a-4519-4ba0-b3cf-48c944e4df4d) | 256 India Code items, 3,617 substantive pages |
| [Telangana collection](https://indiacode.gov.in/collections/054717c0-5b42-4260-905b-1549c82885af) | 293 India Code items, 7,714 substantive pages |
| Earlier Motor Vehicles and Legal Services Acts | 21 and 4 selected sections respectively, including 17 additions from the verified pilot PDFs |

The [source manifest](legal/manifest.json) stores page numbers or provision labels, official links and hashes. [All attachments](legal/state-coverage.csv) records the initial extraction of 607 PDFs including alternate editions and legacy fonts. Use [indexed state inventory](legal/indexed-states.csv) for final coverage after OCR and attachment selection. Each of 549 unique catalogue items has one selected copy. English text was preferred where available. The additional 58 files are retained for comparison. Archive checksums differ for all 607 downloaded IndiaCode-marked PDFs. The reason is unconfirmed. The SHA-256 values identify the public downloads only. The archive data cannot be represented as independently verified.

The 549 selected files have 11,339 pages. Eight blank or page-number-only pages were skipped. Four Telangana pages and the 14-page Telugu Andhra Pradesh Economic Development Board Act were processed with local OCR. Confirm spelling, numerals and wording against the original. Titles follow catalogue metadata. A catalogue entry may itself amend or repeal an earlier law. Scope is limited to these two collections on the retrieval date. No claim of complete coverage of every state enactment, gazette, local rule, amendment or court interpretation. The central texts are document snapshots, not a consolidated current-law service. In particular, check amendments and commencement separately. Public access does not by itself establish redistribution rights.

## Retrieval

Exact references such as COI-21A, BNS-303, BNSS-531, CPA-35 and TG0981F9F8-P40 open the specified provision or page. For state questions include Andhra Pradesh or Telangana and the Act title. The source library filters jurisdiction, title, provision and page. State section searches use text matching on pages, not a verified section concordance. Central schedules are indexed by page. Queries without a state generally use the central corpus.

The MCP stdio tools are list_sources, get_provision, search_laws and verify_citation. PostgreSQL full-text search covers the extracted text. Central embeddings cover overlapping passages. State embeddings use the Act title and a compact set of frequent content words per page. All-MiniLM generates 384-dimensional vectors. PostgreSQL cosine scoring and text search rank the results. The top matches are checked against stored excerpts before Spring attaches official links. Ollama Qwen3.5:4b provides English, Telugu and Roman Telugu text, with reference-only fallbacks for OCR, long or sensitive historic texts and potentially misleading penalty amounts. Language filtering, ranking and model interpretation are fallible. Validate all legal conclusions with qualified reviewers.

## Rebuild and checks

For a routine restart use start.ps1. For a database-only rebuild from the existing extracted files, run database.ps1 by dot-sourcing it, then tools/publish.py. The publish step replaces only the two legal tables in one transaction and stages a new manifest. Stop the app for rebuilds and restart after a successful publish. Earlier accounts and chat history stay separate. Old answers retain their PDF URLs but the section drawer uses the current index.

For a reproducible rebuild of this snapshot use the installed Python 3.12 virtual environment, tools/requirements.txt, Ollama with all-minilm:22m and qwen3.5:4b, and the initialized project database. The download cache is under legal/states. Do not mix new editions with cached files. Reassess page boundaries, hashes, catalogues, OCR selections and title matching when updating to a different snapshot.

```powershell
. .\database.ps1
$py = '.\.venv\Scripts\python.exe'
foreach ($step in 'restore_snapshot','state_data','download_states','ocr_state','expand') {
    & $py -X utf8 "tools/$step.py"
    if ($LASTEXITCODE) { throw "Failed at $step" }
}
& $py -X utf8 tools/pages_state.py build
if ($LASTEXITCODE) { throw 'State extraction failed' }
& $py -X utf8 tools/publish.py
if ($LASTEXITCODE) { throw 'Publication failed' }
& $py -X utf8 tools/test_retrieval.py
```

After the app is running, use node verify.mjs. Tests cover all manifest IDs and digest fields, nonzero vectors, sample citations, both jurisdiction filters and 33 retrieval scenarios. They do not establish fidelity of every paragraph. The browser test confirmed source counts, Article 21A expansion and PDF page 42.

## Windows extension installation

The project-specific PostgreSQL 19 database on loopback port 55432 loads [pgvector v1.0.0](https://github.com/pgvector/pgvector/tree/5ffa949c3f286ec8fe3b37ec4c17dd24d2522afc) from %LOCALAPPDATA%\\NyayaAssist\\pgvector. Keep this directory and the database together. No changes to the instances on ports 5432 or 5433. The source build used MSYS2 UCRT64 GCC and installed PostgreSQL 19 headers and postgres.lib, with [PostgreSQL's strtof compatibility source](https://github.com/postgres/postgres/blob/REL_19_STABLE/src/port/strtof.c) for MinGW. The SQL and control file are in its extension subdirectory, with an absolute module path. PostgreSQL 19 [extension_control_path](https://www.postgresql.org/docs/19/runtime-config-client.html) is configured for nyaya. Rebuild and retest the DLL before changing the major PostgreSQL version. Only vector insertion, dimensions and exact cosine retrieval have been exercised here. No HNSW or IVFFlat index is needed for the original pilot. Benchmark approximate search before scaling beyond this snapshot.




## Multilingual chat

The default is qwen3.5:4b. Set NYAYA_MODEL before starting Spring to override it. Chat accepts language values auto, en, te and te-Latn. The response includes language and route. Roman Telugu uses local transliteration for generated replies. The former six topic-specific response templates were removed. Subject headings in tools/topics.py influence retrieval only. The first-turn preview shares a five-second lookup by hashed query with chat. The cache contains public source metadata and statutory text, never an answer. See [test results and limitations](evaluation/AUDIT.md).
