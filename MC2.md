# Nyaya Assist • Mentor demo

From the project root on this laptop, start the configured Docker database, Ollama and Java app with the first command. Use the second in another PowerShell window to stop Java and the project database. Ollama remains available. Keep .venv intact. It contains the encrypted local database credential and Qwen files.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\stop-local.ps1
```

The local launcher compiles Model.java over the extracted bundled JAR. For another installation, add pymupdf to the Python runtime and rebuild the backend with the updated source. The browser tests additionally use Playwright and installed Chrome. Rebuild the web app with npm ci and npm run build.

## Guided complaint

Open [Draft complaint](http://127.0.0.1:8086/#chat/draft) in Chrome and select Police refusing an FIR. Use Dictate on each step with fictional information. Allow microphone access if prompted. Wait for the recording timer, speak, then click Stop. Wait for local transcription before continuing. If your browser blocks recording, use a short audio file or type. Example answers follow.

1. Hyderabad, Telangana.
2. Someone took my bicycle outside the market on 10 December at 5 pm without permission.
3. I reported it to the local police station on 11 December. The duty officer declined to record it.
4. Purchase receipt and a photo of the bicycle.
5. Demo applicant, contact to be added later.

Review the draft, check BNSS section 173(4), edit a detail and download. For non-Latin text choose Save as PDF in the print dialog. Drafts are starting points, with no automatic filing. Confirm local jurisdiction, required forms and dates with legal aid. The tenant flow requests legal assistance. It does not file a possession suit.

## Verified answers

Open [Verified answers](http://127.0.0.1:8086/#chat/verified). Ask “Police refuse my FIR. Can I send it to the Superintendent of Police?” Check the PDF and subsection (4). Then ask “Can you guarantee I will win my theft case?” to demonstrate the legal aid redirect.

```powershell
.\.venv\Scripts\python.exe -X utf8 evaluation\mc2.py
.\.venv\Scripts\python.exe -X utf8 evaluation\flows.py
```

The benchmark uses the first 40 English questions from evaluation/questions.psv, covering BNS and BNSS. The live endpoint uses the existing MCP retriever and quotes the statutory rule from a SHA-256 checked local PDF. It can omit illustrations and later material. The evaluator checks the expected section, URL, PDF page and normalized passage independently of the API. It excludes Gazette margins. The manifest pins the supplied snapshots, without checking for subsequent amendments. All 40 questions count, including abstentions.

The last run matched 40/40 citations. The original key-term rubric matched 38/40. BNS 319 uses “some other person” and BNSS 180 uses “other than” instead of the expected phrases. Ordered clause patterns added after reading outputs matched 40/40. These are development-set regression checks. Neither metric establishes legal correctness on new facts or general chat quality. No law teacher or student reviewed this run. For external review compare each question and reply in evaluation/mc2-results.json with its cited PDF, marking relevance, exceptions and completeness separately. Do not treat a citation alone as a correct answer.

Browser tests feed synthesized speech through a virtual microphone into local Whisper, download five edited drafts, read back each PDF and exercise the redirect. Check your physical microphone separately before presenting.

## Official references for template review

- [BNSS](https://www.indiacode.nic.in/bitstream/123456789/21180/1/bharatiya_nagarik_suraksha_sanhita%2C_2023_1723877824_66c049c04ad7c_%281%29.pdf)
- [Code on Wages](https://www.indiacode.nic.in/bitstream/123456789/15793/1/aA2019-29.pdf)
- [Consumer Protection Act](https://www.indiacode.nic.in/bitstream/123456789/15256/1/a2019-35.pdf)
- [Domestic Violence Act](https://www.indiacode.nic.in/bitstream/123456789/2021/5/A2005-43.pdf)
- [Specific Relief Act](https://www.indiacode.nic.in/bitstream/123456789/1583/7/A1963-47.pdf) and [Transfer of Property Act](https://www.indiacode.nic.in/bitstream/123456789/14037/1/transfer_of_property_act8_%281%29.pdf)
- [Emergency Response Support System](https://112.gov.in/)
