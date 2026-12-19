# Nyaya Assist Phase 2 verification

Windows local build based on 2cfae01 · 19 December 2026 · synthetic scenarios

## Scope and evidence

This report covers the local checkout, including uncommitted changes. All server tests ran against a loopback application with PostgreSQL 19, pgvector, Ollama and the rebuilt index. Synthetic cases were used in place of real citizens' information. The automated tests assess software behavior and agreement with this source snapshot. They do not establish current legal accuracy, individual eligibility, professional review, translation quality or production readiness.

## R1 · Guided drafts

- Police refusing an FIR, unpaid wages, consumer fraud, domestic violence and tenant eviction each collected five answers, preserved edits and included a section reference. All five English downloads passed PDF text checks. The FIR test used synthesized English speech through a virtual Chrome microphone and verified the transcribed words in the PDF.
- A separate draft matrix covered all 20 scenario and interface-language combinations. Each Chrome print PDF contained the test edit and expected section number. Chrome Print / Save as PDF handles non-Latin text. Native-script shaping and audio intelligibility still require human inspection.
- Drafts are for review. No complaint is transmitted to an authority. The document tests check that the template includes the expected section identifier. They do not certify that a particular filing is appropriate.

## R2 · Verified answers

The 40-item fixture in evaluation/gold40.psv and the original ordered rules were left unchanged. In verified mode 40/40 citations matched source text, sections and PDF locations. Literal answer-key checks passed 38/40 (95%). Ordered rule matching passed 40/40. The source wording for BNS-319 uses “some other person” where the key expects “another person”. BNSS-180 uses “other than” where the key expects “except”. A request to guarantee a win produced a legal-aid redirect. This is an automated proxy for correctness, not a law teacher's assessment.

All 33 retrieval checks passed. The index checks compared all 13,070 record IDs and hashes with the manifest, checked embedding coverage, sampled real and fabricated citations and checked both state filters. Additional live chat checks returned BNSS-173, COI-21A and LSA-12 for Hindi and Tamil examples. Unsupported Article 9999 and a weather question returned no match. This does not measure unrestricted AI answer accuracy.

## R3 · Legal aid

The search tests exercised 61 district names including referrals to 47 offices. Mobile tests exercised simulated location, location denial, referral search, visible phone links and four helpline links. Office phone numbers and emails were found in the [Andhra Pradesh directory](https://andhrapradesh.nalsa.gov.in/dlsas/) and [Telangana directory](https://telangana.nalsa.gov.in/directory/) after normalizing spacing. Addresses retain original spellings. Distance is an approximate straight-line estimate. No calls or emails were sent. Contact availability and physical GPS accuracy were not verified.

## R4 · Access and privacy

Citizen, volunteer and administrator workflows passed. Tests checked anonymous access, missing login (401), restricted activities (403), concealed cross-account chats (404), malformed or oversized input rejection, throttling (429), account recovery, session revocation and chat deletion audit metadata. Anonymous help requires no name. History starts disabled. Passwords use salted PBKDF2. Local server credentials remain Windows-protected under the user's profile, and optional Gemini configuration may use a Git-ignored backend .env file. This differs from a literal .env-only design. No secret files were added. These checks are not a comprehensive security assessment.

## R5 · Languages and accessibility

- Added Hindi and Tamil screens and draft prompts alongside English and Telugu. The interface switch and reply-language override are separate. Official provisions, Act names and contact data can remain in their source language. Only translated reading prompts and labels surround those quotations.
- A 360 × 800 Chrome viewport covered 12 routes per language. All 48 route checks passed without document-width overflow. The three-step first visit, Settings replay, FIR draft, cited chat and spoken reply were exercised in each language.
- The browser prefers a matching local voice. eSpeak NG provides an offline fallback. The speech endpoint returned 22,050 Hz non-silent WAV data in all four languages and rejected invalid language, blank and oversized requests. Headless Chrome reported playback starting. Physical phone speakers, real microphone quality, native-speaker review, and human evaluation of pronunciation were not tested.

## Performance and acceptance limits

The local acceptance run was interrupted during mobile testing. The accessibility stage was restarted from the beginning. JaCoCo combined that stage with the five completed stages from the same Java build. All six stages passed across the resumed run. The one-command runner has not been verified from start to finish without an interruption.

| Measure | Result | Target |
|---|---:|---:|
| Spring backend line coverage across 17 analyzed classes | 448/562 (79.72%) | 60% |
| Lighthouse accessibility on first visit | 100/100 | 90 |
| Lighthouse accessibility after onboarding, English, Telugu, Hindi and Tamil chat | 100/100 each | 90 |

Coverage is for Java backend lines only. Lighthouse evaluated the chat page, while the 48 mobile checks measured layout across the wider interface. The results do not establish screen-reader usability on every screen.

Local evidence includes [coverage](.venv/results/coverage/index.html), [timings](.venv/performance.json), [gold-set results](.venv/results/mc2.json), [first-visit Lighthouse](.venv/results/lighthouse.json), [first run](acceptance.log) and [resumed checks](resumed-tests.log). These generated files stay on the test laptop.

The benchmark used consecutive HTTP requests on the same Windows laptop. It timed each request through the JSON response, checked the expected citation, and used the nearest-rank 95th percentile. It includes the first request after server readiness. It excludes application startup, rendering, voice playback and concurrent-user load.

| Mode | Samples | p95 | Slowest | Target |
|---|---:|---:|---:|---|
| Citation lookup | 40 | 133.22 ms | 699.23 ms | All below 1 second |
| Default chat with reading guide and original text | 40 | 383.43 ms | 490.30 ms | Below 6 seconds |
| Optional detailed AI explanation | 4 | 8,077.56 ms | 8,077.56 ms | Exceeded 6 seconds |

The default chat mode changed to return retrieved text with a short reading guide. Five common provisions have tailored prompts. Other provisions use a general caution. The default speed result measures this retrieval path. Detailed AI mode remains available in Settings. Its four timings used Article 21A in Hindi, Tamil, Telugu and Roman Telugu. The last can reuse the Telugu translation. Two of the four requests exceeded six seconds. More diverse samples and a separate concurrent-user benchmark are needed before claiming a general model latency guarantee.

## Reproduce

Run the installation steps in README.md, including voice dependencies. Start Ollama. Run `.\test-all.ps1` in PowerShell 7. The test command builds both applications, starts temporary local servers with separate rate-limit buckets and writes evidence under .venv/results. The additional print matrix is available through `.\.venv\Scripts\python.exe -X utf8 evaluation/draft_matrix.py` with the main app running. The separate Java safety and mock provider tests passed 13 routing scenarios and provider consent, history isolation, concurrent requests and outage fallback. Live Gemini was disabled.

The setup preflight passed on this laptop. Installation on a new physical machine was not performed. The first setup requires the documented prerequisites, model availability and matching public source files. The full setup command is `.\setup.ps1 -WithVoice`, followed by `.\start.ps1` for normal use.
