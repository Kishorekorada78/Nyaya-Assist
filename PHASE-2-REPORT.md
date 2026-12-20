# Nyaya Assist Phase 2 verification

Windows · tested application commit `1e0a5e0` · 20 December 2026 · synthetic scenarios

## Live multilingual retest

I replayed the 12 questions in the [Phase 2 demo checklist](PHASE-2-DEMO.md) through the frontend proxy at `/api/chat`. Each request used automatic language detection, an empty conversation, saving off and detailed generation off. The response language and first citation matched expectations on **12/12** requests. **11/12** returned exactly the expected citation list.

| Topic | Languages tested | Observed citations |
|---|---|---|
| Unpaid salary | Telugu, Hindi, Tamil, English | All four returned COW-17 and COW-45 |
| FIR refusal | Telugu, Hindi, Tamil, English | All four returned BNSS-173 first. Telugu also returned BNSS-273 |
| Theft | Telugu, Hindi, Tamil, English | All four returned BNS-303 |

**Open retrieval issue.** The broad Telugu question “పోలీసులు నా ఫిర్యాదు తీసుకోవడం లేదు. నేను ఏం చేయాలి?” produced an extra BNSS-273 citation. A separate follow-up check with “పోలీసులు FIR నమోదు చేయలేదు” returned only BNSS-173. Keep both phrasings for regression testing.

These checks measure language selection and citation routing. The full-suite results below come from the preceding run on the same application code. The documentation update did not change the application or rerun that suite.

## Scope and evidence

This report covers the expanded legal index, multilingual chat and frontend directory change. All server tests ran against a loopback application with PostgreSQL 19, pgvector, Ollama and the rebuilt index. Synthetic cases were used in place of real citizens' information. The automated tests assess software behavior and agreement with this source snapshot. They do not establish current legal accuracy, individual eligibility, professional review, translation quality or production readiness.

## R1 · Guided drafts

- Police refusing an FIR, unpaid wages, consumer fraud, domestic violence and tenant eviction each collected five answers, preserved edits and included a section reference. All five English downloads passed PDF text checks. The FIR test used synthesized English speech through a virtual Chrome microphone and verified the transcribed words in the PDF.
- A separate draft matrix covered all 20 scenario and interface-language combinations. Each Chrome print PDF contained the test edit and expected section number. Chrome Print / Save as PDF handles non-Latin text. Native-script shaping and audio intelligibility still require human inspection.
- Drafts are for review. No complaint is transmitted to an authority. The document tests check that the template includes the expected section identifier. They do not certify that a particular filing is appropriate.

The browser regression test starts a second recording and selects New chat on the same route. It verifies that every microphone track ends and the composer is empty. Navigation also invalidates pending speech, and clearing a conversation stops audio and resets cloud consent.

## R2 · Verified answers

The 40-item fixture in evaluation/gold40.psv and the original ordered rules were left unchanged. In verified mode 40/40 citations matched source text, sections and PDF locations. Literal answer-key checks passed 38/40 (95%). Ordered rule matching passed 40/40. The source wording for BNS-319 uses “some other person” where the key expects “another person”. BNSS-180 uses “other than” where the key expects “except”. A request to guarantee a win produced a legal-aid redirect. This is an automated proxy for correctness, not a law teacher's assessment.

All 44 retrieval checks passed. The index checks compared all 13,072 record IDs and hashes with the manifest, checked embedding coverage, sampled real and fabricated citations and checked both state filters. Additional live chat checks returned BNSS-173, COI-21A and LSA-12 for Hindi and Tamil examples. Unsupported Article 9999 and a weather question returned no match. This does not measure unrestricted AI answer accuracy.

### Wage retrieval

The previous index did not include the Code on Wages. The rebuilt index has 556 source documents, 13,072 records and 15,054 embeddings of 384 dimensions. The two added records produce six chunks. Separate checks extracted [section 17 on page 9](https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf#page=9) and [section 45 on page 20](https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf#page=20) from the hash-checked official PDF and matched their full normalized text to the database (1,148 and 2,273 characters respectively).

Recognized unpaid-wage and payment-timing phrases retrieve both indexed sections by ID. An exact section lookup takes priority. Chat returns a fixed localized summary after checking the citations. These are separate checks from the unchanged 40-question evaluation. Other wage topics and ambiguous statements may need more detail or another source.

The 360 px browser tests passed for Telugu, Hindi, Tamil and English salary questions. Each answer included both references with the expected PDF page targets. Verified mode returned the first matching provision. Six unrelated questions avoided section 17. These tests check routing, expected phrases and link targets. They do not establish legal eligibility or translation quality.

## R3 · Legal aid

The search tests exercised 61 district names including referrals to 47 offices. Mobile tests exercised simulated location, location denial, referral search, visible phone links and four helpline links. Office phone numbers and emails were found in the [Andhra Pradesh directory](https://andhrapradesh.nalsa.gov.in/dlsas/) and [Telangana directory](https://telangana.nalsa.gov.in/directory/) after normalizing spacing. Addresses retain original spellings. Distance is an approximate straight-line estimate. No calls or emails were sent. Contact availability and physical GPS accuracy were not verified.

## R4 · Access and privacy

Citizen, volunteer and administrator workflows passed. Tests checked anonymous access, missing login (401), restricted activities (403), concealed cross-account chats (404), malformed or oversized input rejection, throttling (429), account recovery, session revocation and chat deletion audit metadata. Anonymous help requires no name. History starts disabled. Passwords use salted PBKDF2. Local server credentials remain Windows-protected under the user's profile, and optional Gemini configuration may use a Git-ignored backend .env file. This differs from a literal .env-only design. No secret files were added. These checks are not a comprehensive security assessment.

## R5 · Languages and accessibility

- Auto-detect follows the question in Telugu, Hindi, Tamil and English. Common topics have short localized summaries and expandable source text. Other regional questions can use the local model or a localized fallback. The interface language is separate from the spoken answer. Original legal documents and contact details retain their source language.
- A 360 × 800 Chrome viewport covered 12 routes per language. All 48 route checks passed without document-width overflow. The three-step first visit, Settings replay, FIR draft, cited chat and spoken reply were exercised in each language.
- The browser prefers a matching local voice. eSpeak NG provides an offline fallback. The speech endpoint returned 22,050 Hz non-silent WAV data in all four languages and rejected invalid language, blank and oversized requests. Headless Chrome reported playback starting. Physical phone speakers, real microphone quality, native-speaker review, and human evaluation of pronunciation were not tested.

## Performance and acceptance limits

The final one-command run of `.\test-all.ps1` completed all six stages without interruption. It included the new microphone regression and both detailed performance checks. After restarting the backend, the salary and unrelated-topic tests also passed through the Vite proxy on port 5173.

| Measure | Result | Target |
|---|---:|---:|
| Spring backend line coverage across 17 analyzed classes | 523/640 (81.72%) | 60% |
| Lighthouse accessibility on first visit | 100/100 | 90 |
| Lighthouse accessibility after onboarding, English, Telugu, Hindi and Tamil chat | 100/100 each | 90 |

Coverage is for Java backend lines only. Lighthouse evaluated the chat page, while the 48 mobile checks measured layout across the wider interface. The results do not establish screen-reader usability on every screen.

[Per-request benchmark results](evaluation/phase2-performance.json) include section identifiers, languages, routes and timings. The suite writes the other machine-local evidence to `.venv/results` (coverage, Lighthouse and gold-set checks).

The benchmark ran consecutive HTTP requests on a Windows laptop with an Intel Core 5 120U CPU and local Qwen 3.5 4B. It measured through the complete JSON response and checked each expected citation. The nearest-rank p95 includes the first request after server readiness. Startup, browser rendering, speech playback and concurrent users are outside these timings.

| Mode | Samples | p95 | Slowest | Target |
|---|---:|---:|---:|---|
| Citation lookup | 40 | 177.61 ms | 197.65 ms | All below 1 second |
| Default chat with reading guide and original text | 40 | 498.33 ms | 562.18 ms | Below 6 seconds |
| Detailed multilingual lookup | 4 | 5,135.47 ms | 5,135.47 ms | Below 6 seconds |
| Detailed English scenarios | 3 | 5,019.68 ms | 5,019.68 ms | Below 6 seconds |

The Article 21A sample measured Hindi at 5,135.47 ms, Tamil at 4,768.01 ms and Telugu at 4,100.45 ms. Roman Telugu reused the Telugu answer and took 165.04 ms. Excluding reuse leaves the same p95. Theft, snatching and extortion used fresh local generation. With just six fresh samples across both groups, the combined p95 is the maximum. The separate wage checks are excluded from these timings.

The backend now preloads weights at startup and requests 30 minutes of residency. A short direct provision lookup returns a concise generated takeaway with a link to the original text. The prompt uses a glossary for the education phrase in the multilingual sample. This changes the response format from the earlier translation test. For a direct definition request the backend can omit later penalty subsections from model input when they match a narrow pattern. The additional Java checks cover this selection, mixed questions and exceptions.

These results cover a warm model on this laptop. They do not establish performance for cold loads, longer conversations, arbitrary languages or concurrent users. Generated explanations still need human review.

## Reproduce

Run the installation steps in README.md, including voice dependencies. Start Ollama. Run `.\test-all.ps1` in PowerShell 7. The test command builds both applications, starts temporary local servers with separate rate-limit buckets and writes evidence under .venv/results. The additional print matrix is available through `.\.venv\Scripts\python.exe -X utf8 evaluation/draft_matrix.py` with the main app running. The separate Java safety and mock provider tests passed 13 routing scenarios and provider consent, history isolation, concurrent requests and outage fallback. Live Gemini was disabled.

The setup preflight passed on this laptop. Installation on a new physical machine was not performed. The first setup requires the documented prerequisites, model availability and matching public source files. The full setup command is `.\setup.ps1 -WithVoice`, followed by `.\start.ps1` for normal use.
