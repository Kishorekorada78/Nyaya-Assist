# Nyaya Assist | Team Karna 2.0
## Product and engineering review • 17 December 2026 • Pending approval

Basis — [Legal Rights AI Guide](https://chatgpt.com/g/g-p-6b214870018c8191bc13386726d1b66b-nyaya-assit/c/6b214c53-d9d0-83ee-a794-ef950f39745a), nine exchanges visible in the Chrome project. The share URL failed so exact snapshot equivalence is unconfirmed. The referenced presentation was not independently reviewed. No build or training has started.

## 1. What changed during the conversation

| Discussion | Decision for review |
|---|---|
| Student repeatedly called to a station, rider reporting abuse and detention | Help people decide what to do while under pressure. Never assume their role, fault or location. |
| Team's own MCP and PDF collection | Store reviewed provisions in a database. Expose narrow, testable search and verification tools via MCP. |
| No budget for API keys | Local inference and local search. Cache reviewed contact records. |
| Feasibility and personal ownership | One Java service for chat orchestration plus a small legal tool server. Measure Telugu quality and latency before committing to a model. |
| First sample UI and long answers rejected | Put a short action and a ready-to-say sentence above legal detail. |
| Escalation requested and final format accepted | Explain what to do if ignored, where to complain, possible outcomes and safety. Give sources for legal claims. |

The latest request puts frontend review and implementation first. The earlier MCP-first sequence is superseded. Keep the response contract stable across fixtures and live results.

## 2. Problem and hackathon case

A Telugu or English speaker facing an authority often lacks three things at the moment of need — a safe first step, words to use and a reliable escalation route. The product converts a short account into a checkable action plan. Test this hypothesis with five consenting volunteers using fictional incidents. Ask them to identify the next step and the appropriate contact with and without the prototype. Record time, wrong choices and comprehension. Never request personal case files.

Good fit for access to justice, civic technology, inclusion and applied AI tracks. A general legal chat demo is easy to duplicate. [Tele-Law](https://www.doj.gov.in/static/uploads/2026/04/b915aaee940e3b0ebd8315afe2b7945c.pdf#page=136) already connects people to legal consultation. Position this as preparation for that conversation. Distinctive demonstration — change one material fact and show the advice, source and referral change together. No event rubric or selection data was supplied. No winning percentage is justified.

Pilot proposal — one verified district in Telangana, provisionally Hyderabad, with jurisdiction confirmed before routing. Telugu, Roman Telugu input and simple English. Cover women questioned as witnesses, traffic stops involving disputed vehicle detention, and threats during either situation. Expand later to Andhra Pradesh, consumer, employment and other issues after separate review. No automatic filing, guilt determinations, guaranteed penalties, live voice calls or all-India coverage claims.

## 3. Prototype specification

| View | What the user sees | Required interaction |
|---|---|---|
| Start | New chat, Telugu / English, private session, three scenario prompts, emergency link, text field, mic and send | No mandatory account. Examples populate editable text. Warn against entering IDs. |
| Conversation | User message, editable transcript, one relevant question, quick replies including Unsure | Ask role or notice type only when it changes the answer. Recompute when facts change. |
| Guidance inside chat | Three short steps, copyable phrase, Read aloud / Stop, If ignored, Sources, Draft complaint, Find help | Keep first view under about 90 words. Expand details on request. Stop audio on navigation. |
| Evidence drawer | Act, section, subsection, exception, effective date, jurisdiction, original excerpt, source URL, checked date | Link each claim to its own evidence. Label Telugu paraphrases. Unsupported claims stay hidden. |
| Find help | District selector, authority type, contact cards, hours if verified, call, directions, optional map | Manual district works without GPS. Ask before using location. Distinguish legal aid from a complaint recipient. |
| Draft | Recipient, date, place, sequence of events, requested remedy, evidence checklist, preview | Use placeholders for unknowns. Allow edit, copy and print to PDF. Never send. |
| History and settings | Search past chats, rename, delete, language, voice, retention | Opt-in saving. Private chat excluded from search. Clear session and stop recording on exit. |

Desktop — 264px collapsible history rail, centered reading column up to 760px, 360px source panel when space permits. Mobile — drawer for history, bottom sheet for sources, composer above keyboard. Use off-white, deep navy text, teal actions, red only for immediate danger. Noto Sans Telugu with 1.65 line spacing, 16–18px body, 44px tap targets. Check keyboard focus, screen reader labels, 200% zoom and 360px width. Avoid official seals and misleading confidence scores.

Search history and Search legal sources have separate labels and scopes. Source search opens reviewed records, never an unrestricted web search. Microphone states are permission, recording, stop, cancel, preview and send. Denial returns to typing. A failed model shows retry and verified contacts. A failed map keeps the list. A missing citation removes the associated legal conclusion.

## 4. What a useful response looks like

**Input** — మా ఫ్యామిలీ కేసులో కాలేజీ టైమ్‌లో స్టేషన్‌కి రమ్మంటున్నారు.

**First question** — మిమ్మల్ని సాక్షిగా పిలిచారా, లేక కోర్టు నుంచి సమన్లు వచ్చాయా? తెలియకపోతే “తెలియదు” ఎంచుకోండి.

**After the user confirms she is a woman being questioned as a witness under the applicable investigation procedure**

1. Ask for the request in writing. Keep a record of dates and messages.
2. You can ask to speak at your residence. Under [BNSS 179(1)](https://www.indiacode.nic.in/bitstream/123456789/21920/1/the_bharatiya_nagarik_suraksha_sanhita%2C_2023.pdf), a woman covered by this provision cannot be required to attend elsewhere. She may attend the station voluntarily.
3. If pressure continues, seek legal help through [15100](https://kerala.nalsa.gov.in/legal-aid/).

**Say this** — “నేను విచారణకు సహకరిస్తాను. దయచేసి వివరాలు రాతపూర్వకంగా పంపి, మా ఇంటి దగ్గర నా వాంగ్మూలం తీసుకోండి.”

**If ignored** — Offer the local escalation route only once verified. Explain what the authority may review. Show disciplinary outcomes only if backed by the applicable rules. Never promise punishment. A court summons or different role triggers a separate review. Never tell the user to ignore a notice.

**Traffic case** — Separate the reported helmet issue from the officer’s conduct. Ask what reason appears on the detention receipt. Offer a calm request for the written grounds and release procedure. Check [Motor Vehicles Act](https://upload.indiacode.nic.in/showfile?actid=AC_AN_91_1509_00001_00001_1615395034070&filename=aaa1988___59.pdf&type=actfile) sections 129, 194D and 207, amendments and local rules before making claims. Do not infer unlawful seizure from one fact.

**Threat case** — Show a safe-exit prompt and [112](https://112.gov.in/) immediately for imminent danger, even if the model is offline. Never require evidence collection or a long questionnaire first.

## 5. Backend and data contracts

React + TypeScript + Tailwind → Spring Boot + Spring AI → internal Nyaya Legal MCP → PostgreSQL + pgvector. Ollama generates text locally. Start with a single backend process and a separate MCP boundary. Do not expose database credentials or unrestricted SQL to the model.

1. Validate language, length and user-selected jurisdiction. Detect urgent risk before waiting for retrieval. Redact sensitive identifiers from diagnostics.
2. Extract role, event date, notice kind and issue. Keep unknown facts explicit. Ask one question if it changes applicability.
3. Search exact Act and section first, then combine keyword and multilingual vector candidates. Filter by effective date and jurisdiction. Return parent provision, exceptions and related procedure together.
4. Supply only reviewed evidence to the model. Generate structured fields. Validate section IDs, dates, claim support and authority records. A matching section number alone does not prove a claim. Use reviewed templates for high-risk claims and abstain when evidence conflicts.
5. Render actions first. Offer more detail, drafting and voice on demand. Store only opted-in history. Keep drafts client-side by default.

| Interface | Contract |
|---|---|
| POST /v1/guidance | message, locale, confirmed facts, district → status, question, steps, sayThis, ifIgnored, authorityIds, possibleOutcomes, safety, claimSources |
| GET /v1/sources/{id} | immutable provision version, excerpt, link, dates |
| GET /v1/help | district and issue → verified contacts and review dates |
| POST /v1/drafts | confirmed facts and authority ID → editable draft and missing fields |
| POST /v1/transcribe and /v1/speech | short audio → transcript, approved text → audio. Discard temporary files. |
| GET /v1/chats and DELETE /v1/chats/{id} | saved sessions only, enforce owner checks and cascade deletion |

MCP tools in order — search_laws, verify_citation, get_complaint_authority, get_escalation_path, get_complaint_procedure. Then get_legal_rights, get_possible_penalties and find_nearby_offices. Keep generate_complaint draft-only. Use read-only access for lookup. Treat retrieved text as data. Restrict links to reviewed destinations.

Tables — sources, provision_versions, chunks, authorities, escalation_routes, response_templates, eval_cases. Optional users, sessions, messages and message_sources. Store source URL, checksum, issuer, dates, language, reviewer and license. On amendment, retain historic versions, invalidate affected answers and rerun tests. Encrypt saved content, avoid raw prompt logs, enforce per-user access and rate limits. No training on private chats.

## 6. Free data and model plan

| Source | Use and limits |
|---|---|
| [India Code](https://www.indiacode.nic.in/) and [Legislative Department](https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf) | Find current Acts and constitutional provisions. Verify amendments and commencement against [eGazette](https://egazette.gov.in/). Record reuse terms before copying or distributing. |
| [Telangana SLSA](https://telangana.nalsa.gov.in/) and [112](https://112.gov.in/) | Manually verify local legal aid and emergency contacts. Obtain police complaint routes separately from the relevant official commissionerate. No unverified numbers. |
| [Indian Supreme Court judgments](https://registry.opendata.aws/indian-supreme-court-judgments/) | Registry lists CC BY 4.0. Optional later research. Preserve credit and change notices, screen for personal data, and verify subsequent legal treatment. Avoid a bulk download for the pilot. |
| [AI4Bharat IndicQA](https://huggingface.co/datasets/ai4bharat/IndicQA) | CC BY 4.0. Telugu reading comprehension benchmark. It cannot establish legal accuracy. |
| Team-authored fictional scenarios | Main project-specific evaluation dataset. Include misspellings, incomplete facts, Telugu-English mixing, threats and out-of-scope cases. Get bilingual and legal review. |

Public access does not establish training rights. Maintain attribution, license version and retrieval date. For unclear reuse terms, keep references and original reviewed summaries pending clearance.

**Collection target** — 20–30 relevant provisions and procedures, 10 verified assistance records and 60 scenario families × 3 language variants = 180 prompts. Assign 40 families to development, 10 to validation, 10 to a locked test set. Keep translations and paraphrases together. Label expected question, safe steps, forbidden claims, correct provision, authority, danger flag and review status. Example family W01 changes police witness request to court summons to test whether the answer changes.

**Model strategy** — Start with retrieval and reviewed response templates. Index section-level content with BGE-M3 as a candidate. Compare the existing Qwen2.5 3B installation with a quantized Qwen3 8B only if memory permits. Test Whisper and Indic Parler-TTS separately, check licenses before distribution. Use a local office list with optional Leaflet map and compliant tile provider. Hardware observed — 15.7 GiB RAM and Intel graphics. No performance benchmark yet. Run speech and generation sequentially. Local demo target is ₹0 paid API usage. Internet, electricity, expert review, hardware and hosting can still cost money.

**Training later** — Measure retrieval misses separately from poor wording. Fix indexing and labels first. If wording still fails, collect a separate licensed, reviewed instruction set, train a small LoRA adapter for response style on suitable hardware and compare against the unchanged benchmark. Keep law updates in retrieval. Never fine-tune on the held-out questions.

## 7. Delivery gates after approval

1. Frontend first — three fixture-driven journeys, source drawer, bilingual text, accessible mobile layout, complaint preview and private history. Label simulated outputs. Acceptance requires keyboard and mobile walkthroughs, including uncertainty and failure states.
2. Evidence — verify pilot district, provision versions, exceptions, authority contacts and reuse rights. No public legal claims before review.
3. Backend — test MCP retrieval independently, then connect the local model and replace fixtures. Validate incorrect citations, unsupported jurisdictions and stale contacts.
4. Voice and nearby help — transcript correction, speech playback controls, manual location fallback, optional maps. Check actual laptop speed.
5. Rehearsal — record retrieval hit@5, citation correctness, invented claims, emergency routing, Telugu comprehension, median and p95 response time. Proposed gates — at least 90% hit@5 on answerable test prompts, zero unsupported high-risk claims and all emergency cases routed immediately in the test set. Report counts and failures. A small pilot cannot prove universal safety.

Suggested ownership — frontend and accessibility, Java/MCP and retrieval, legal data and bilingual evaluation. Combine roles if needed. For a short hackathon cut maps, account sync and voice output first. Preserve the safety flow, verified evidence and editable complaint.

**Three-minute pitch** — 20s describe the fictional student’s difficulty, 40s enter Telugu and confirm role, 40s show words to say and the exact exception, 30s change to court summons, 30s show a draft and referral, 20s show measured results and limitations. Keep a clearly labelled recording or fixture fallback for hardware failures.

**Review decisions** — confirm pilot district, approve the three demo scenarios and choose whether voice is essential in the first demo. Frontend work remains pending approval.
