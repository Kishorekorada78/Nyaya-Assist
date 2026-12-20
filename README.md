# Nyaya Assist

**First time on Windows?** Install the prerequisites below, clone the repository and run `.\setup.ps1 -WithVoice`. After setup finishes, run `.\test-all.ps1` for the full Phase 2 checks. Then use `.\start.ps1` to launch the app. For later starts, only the last command is needed.

[Setup](#1-install-prerequisites) · [Testing](#phase-2-testing-and-demo) · [Troubleshooting](#troubleshooting) · [Measured results](PHASE-2-REPORT.md)

Local legal-information assistant for India with a React frontend, Spring Boot backend, Python MCP tools, PostgreSQL with pgvector and Ollama.

- [Guided drafts and verified answers demo](MC2.md)
- [System architecture](ARCHITECTURE.md)
- [Legal index and retrieval](LEGAL-RAG.md)
- [Benchmark questions](evaluation/gold40.psv) and [measured results](evaluation/mc2-results.json)

## Windows laptop setup from GitHub

Use this guide for a fresh clone on 64-bit Windows. The app runs locally with English, Telugu, Hindi and Tamil screens and an additional Roman Telugu reply mode. It builds its own legal database from public PDFs. No legal-only.dump, Docker, paid API key or copied credentials are needed. The older START-HERE.md describes a separate packaged distribution.

### 1. Install prerequisites

Use a standard Windows account to run the project. Installers may request administrator access. Use the same Windows account for setup and future starts. Allow several GB of free space for downloads, the database and build caches. Keep the laptop plugged in, online and awake during first setup.

| Install | What to select |
|---|---|
| [PowerShell 7](https://github.com/PowerShell/PowerShell/releases) and [Git for Windows](https://git-scm.com/download/win) | Open PowerShell 7 after installation. All commands below run there unless specified. |
| [Node.js](https://nodejs.org/en/download) | Use Node 24 LTS or the tested Node 26, with npm. |
| [JDK](https://adoptium.net/temurin/releases/) and [Apache Maven](https://maven.apache.org/download.cgi) | Use a full JDK 21 or newer and Maven 3.9.x. Set JAVA_HOME to the JDK folder. Add its bin folder and the extracted Maven bin folder to PATH. |
| [Python](https://www.python.org/downloads/release/python-31210/) | Install 64-bit Python 3.12 with pip and the Windows py launcher. |
| [PostgreSQL](https://www.postgresql.org/download/windows/) | Use version 19 with server, command line tools, headers and postgres.lib. Default folder is C:\Program Files\PostgreSQL\19. The project creates its own cluster on port 55432. Leave any existing service on 5432 alone. |
| [MSYS2](https://www.msys2.org/) | Install under C:\msys64 for the pgvector build below. Skip only if pgvector is already installed for this exact PostgreSQL 19 installation. |
| [Ollama](https://ollama.com/download/windows) | Install and open the desktop app. The local service uses port 11434. |
| [Chrome](https://www.google.com/chrome/) | Recommended for microphone access and required for the included browser tests. |

In the **MSYS2 UCRT64** terminal, update packages and install GCC. If the update closes the terminal, reopen UCRT64 and repeat the update before installing GCC.

```bash
pacman -Syu
pacman -S --needed mingw-w64-ucrt-x86_64-gcc
```

### 2. Clone and check the laptop

Open a new **PowerShell 7** window. Use a writable folder outside OneDrive.

```powershell
Set-Location $HOME
git clone https://github.com/Kishorekorada78/Nyaya-Assist.git
Set-Location .\Nyaya-Assist
node --version
npm.cmd --version
java -version
javac -version
mvn.cmd -version
py -3.12 --version
ollama --version
.\setup.ps1 -CheckOnly
```

If PostgreSQL is elsewhere, set `$env:NYAYA_PG_BIN = 'D:\PostgreSQL\19\bin'` using your actual path before the check and in each new terminal. If Windows blocks scripts, review the scripts and use `Set-ExecutionPolicy -Scope Process RemoteSigned` in this session if allowed by your organization.

### 3. Build and start

Run these commands from the repository root. Stop any previous Nyaya server first. For voice and browser tests use the following full setup.

```powershell
.\setup.ps1 -WithVoice
```

For text-only use, run `.\setup.ps1` instead. Run only one setup variant. Wait for **Setup complete** before starting the server.

```powershell
.\start.ps1
```

Keep that terminal open. Once Spring reports that the application started, open [Nyaya Assist](http://127.0.0.1:8086/). Start as a guest or register a new account. Save the recovery code privately if you register.

Setup creates .venv, installs the pinned core Python packages, runs `npm.cmd --prefix frontend ci` and the Java and frontend builds, pulls all-minilm:22m and qwen3.5:4b, and runs rebuild-legal.ps1. That script provisions pgvector, checks source hashes, runs OCR, generates embeddings and tests retrieval. First setup can take considerable time on CPU. The voice option adds Whisper Small and Playwright.

### 4. Verify the installation

In a second PowerShell 7 window, leave the app running and use the same project folder.

```powershell
Set-Location "$HOME\Nyaya-Assist"
Invoke-RestMethod http://127.0.0.1:8086/api/providers
(Invoke-RestMethod http://127.0.0.1:8086/api/laws/BNSS-179).page
. .\database.ps1
try {
    node verify.mjs
    if ($LASTEXITCODE) { throw 'Account or citation test failed' }
    .\.venv\Scripts\python.exe -X utf8 tools/test_retrieval.py
    if ($LASTEXITCODE) { throw 'Retrieval test failed' }
} finally { $env:NYAYA_DB_PASSWORD=$null }
```

Expect indexReady to be true, page 55 for BNSS-179 and 44/44 retrieval checks. Gemini can be false. The snapshot contains 556 documents, 13,072 legal records and 15,054 embeddings of 384 dimensions. In the browser, open Legal sources and search for COI, then filter provisions by 21A. The citation should open page 42. If you installed voice, run `.\.venv\Scripts\python.exe -X utf8 evaluation/flows.py` for synthetic voice, drafts and PDF checks.

### 5. Stop, restart or update

Press Ctrl+C in the server terminal to stop the Java app. The private database may stay running. For a normal restart use only the following commands.

```powershell
Set-Location "$HOME\Nyaya-Assist"
.\start.ps1
```

**Upgrading from the previous Phase 2 release requires an index refresh.** Stop the backend and Vite. Leave Ollama running. Review any local edits before pulling. In PowerShell 7 at the project root run these commands in order, stopping on errors.

~~~powershell
git status
git pull --ff-only
npm.cmd --prefix frontend ci
.\build.ps1
.\rebuild-legal.ps1
.\test-all.ps1
.\start.ps1
~~~

The rebuild replaces legal tables only and reuses local document and vector caches. The previous 13,070-record database will report indexReady=false until refreshed. Fresh setup already includes this step.

Spring serves `frontend/dist/` at port 8086. For live development run `npm.cmd --prefix frontend run dev -- --host 127.0.0.1 --port 5173` in another terminal and visit http://127.0.0.1:5173/#chat with the backend running.

### Test unpaid wages

Choose New chat and leave **Reply in** on **Auto-detect**. An explicit language selection overrides detection for that chat.

| Language | Sample question |
|---|---|
| Telugu | నా జీతం ఇవ్వడం లేదు |
| Hindi | तीन महीने से मेरी सैलरी नहीं मिली |
| Tamil | எனக்கு மூன்று மாதங்களாக சம்பளம் கிடைக்கவில்லை |
| English | My employer has not paid my salary for three months. |

Expect guidance in the same language with links to [section 17](https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf#page=9) and [section 45](https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf#page=20) of the Code on Wages. Select Draft complaint → Wage theft for an editable document. Verified answers checks one provision at a time. Try COW-17 and COW-45 separately. This release indexes only these two wage provisions. Minimum wages, deductions, tax and bonuses require other sources.

With Chrome installed and the backend running, run `.\.venv\Scripts\python.exe -X utf8 evaluation/language_switch.py` and `.\.venv\Scripts\python.exe -X utf8 evaluation/wages.py`. Both are included in the full suite.

### Troubleshooting

| Symptom | Action |
|---|---|
| Missing command or wrong Java version | Reopen PowerShell after editing PATH. Compare java, javac and the Java version reported by Maven. Run setup.ps1 -CheckOnly again. |
| pgvector compilation fails | Check C:\msys64\ucrt64\bin\gcc.exe and the PostgreSQL 19 files include\server\postgres.h and lib\postgres.lib. Run .\setup-vector.ps1 again after fixing prerequisites. |
| Port already in use | Check `Get-NetTCPConnection -State Listen -LocalPort 8086,55432,11434`. Stop a duplicate app you started. The project database and Ollama may already own their expected ports. |
| Download interrupted or model missing | Check `ollama list`. Start Ollama, check internet access and rerun the same setup command. Keep legal/states and legal/vectors.sqlite. |
| Source checksum or page mismatch | Stop and review the named source. Do not bypass the check. Five known India Code PDFs may change stamps and are checked against reviewed text and page images. Other changes require a new reviewed snapshot. |
| Legal sources unavailable or indexReady false | Stop the app, run .\rebuild-legal.ps1, check the last failing step and restart after the retrieval tests pass. |
| Voice unavailable | Check .venv\whisper-small\model.bin, allow microphone access in Chrome and use the loopback URL above. |
| HTTP 429 during repeated tests | Wait a minute for the local rate limit to reset before retrying. |

The project database, extension and Windows-protected credentials are stored under %LOCALAPPDATA%\NyayaAssist. Do not copy that folder between accounts or delete it to troubleshoot. Never commit secrets, account data, model weights or downloaded PDFs. The [local audit](LOCAL-AUDIT.md) records the tested configuration and known limits. Tests check software behavior and do not establish legal accuracy.

## Phase 2 testing and demo

Run the full suite from the repository root after full setup. Stop the interactive server with Ctrl+C first. The suite rebuilds the frontend and starts its own temporary servers. Keep Ollama running and avoid starting another build while Chrome is testing. Allow several minutes. Use a regular PowerShell 7 window under the same account used for setup.

If you already have the previous version, stop the app, review local changes with `git status`, and run `git pull --ff-only` when the working tree is clean. Run `.\setup.ps1 -WithVoice` to refresh dependencies and rebuild the index. Skip the next dependency-only command in that case.

For an existing checkout, run `npm.cmd --prefix frontend ci` and install the local voice dependency with this command before rebuilding.

```powershell
.\.venv\Scripts\python.exe -m pip install espeakng-loader==0.2.4
```

For a fresh checkout, the full setup command above installs the voice, OCR and browser dependencies. Start Ollama and keep the project database available. Chrome, the full Whisper setup and JDK 21+ are needed for the complete test command.

```powershell
.\test-all.ps1
```

Look for **PASS suite** and a coverage percentage at the end. The suite checks the 60% Java line coverage threshold, 90/100 Lighthouse threshold, default chat p95 below six seconds and maximum citation lookup below one second. The suite also enforces p95 below six seconds for fresh local generation in both the multilingual and English scenario samples. It rejects fallback replies and reports translation reuse separately. If testing stops, fix the first error above the traceback and rerun the command. Previous measurements are in the Phase 2 report.

### Measuring detailed responses

Start Ollama before the backend. The backend preloads the configured local model (default `qwen3.5:4b`) without a user prompt. This can add up to 25 seconds to startup. The model stays resident for up to 30 minutes after use, subject to available memory. Set `$env:NYAYA_PRELOAD='0'` before startup to skip preloading. The first generation after eviction can take longer. Use `ollama ps` to check which model is loaded.

For a standalone benchmark, restart the backend before each run to clear the in-memory translation cache. Leave the laptop plugged in and avoid other inference jobs. Run the performance command below before opening any detailed chats. The full suite starts an isolated backend automatically. Timings include local HTTP, retrieval and the complete JSON reply. Startup, speech playback and browser rendering are separate. See [Phase 2 results](PHASE-2-REPORT.md) and the per-request results in `.venv/performance.json`. A failed timing threshold means the measured laptop missed the target. Check model availability, CPU load and memory before rerunning.

### Individual tests

Start the app with `.\start.ps1` and run these optional checks from a second terminal in the project directory. Run one at a time. If you just ran another chat test, wait a minute for rate limits to reset.

| Command | Checks |
|---|---|
| `.\.venv\Scripts\python.exe -X utf8 evaluation/flows.py` | Synthetic microphone input, five PDF downloads, refusal and Telugu draft |
| `.\.venv\Scripts\python.exe -X utf8 evaluation/draft_matrix.py` | All five scenarios in four languages, edits, section numbers and print output |
| `.\.venv\Scripts\python.exe -X utf8 evaluation/mobile.py` | 360 px layout, language switching, onboarding replay and audio playback |
| `.\.venv\Scripts\python.exe -X utf8 evaluation/speech.py` | Offline WAV generation and invalid input handling |
| `.\.venv\Scripts\python.exe -X utf8 evaluation/accessibility.py` | Lighthouse after onboarding in four languages |
| `.\.venv\Scripts\python.exe -X utf8 evaluation/performance.py` | Citation, default chat and detailed response timings |

For the 40-question evaluation, keep the historical results intact by directing new output to a local file.

```powershell
$env:NYAYA_TEST_RESULTS = ".venv/gold40-local.json"
try { .\.venv\Scripts\python.exe -X utf8 evaluation/mc2.py }
finally { Remove-Item Env:NYAYA_TEST_RESULTS -ErrorAction SilentlyContinue }
```

Use the full suite for the role and rate-limit demo. Running both account tests back-to-back on the same server can trigger HTTP 429. The suite separates their quotas.

This builds the app, checks retrieval, starts temporary loopback servers on unused ports, runs synthetic account, role, guided draft, speech, citation, mobile, performance and Lighthouse tests, and generates a JaCoCo report. The first test run downloads the pinned JaCoCo 0.8.14 agent and CLI from Maven Central and checks the digests. Run the suite on a development database. It uses synthetic accounts and removes them, but aggregate audit events can remain. Do not run concurrent suites against one checkout.

Reports are in .venv/results/coverage/index.html, .venv/results/coverage.csv, .venv/results/mc2.json, .venv/results/lighthouse.json, .venv/results/chat-*.json and .venv/performance.json. Use the [Phase 2 report](PHASE-2-REPORT.md) for the measured scope and limitations.

- On first launch select a language and follow three short steps. Use Settings to replay the introduction or enable spoken replies. A device-local voice is preferred. If unavailable, the loopback server synthesizes plain text using eSpeak NG. The fallback reads up to 700 characters. The speech output is synthetic and local. Avoid playing personal details on shared devices.
- Auto-detect follows the question independently of the screen language. Common questions use localized summaries with links to original sources. Other regional queries can require Ollama and may take longer. In Settings select Detailed AI explanation for model-generated answers. Explicit Gemini consent also enables generation. Verified answers retain the original statutory wording. Tests measure match to the source snapshot, not current applicability.
- Use Draft complaint to choose a scenario and answer five questions. Review and edit before downloading. For Indian scripts use Print / Save as PDF, then select Save as PDF in Chrome. Nothing is filed automatically.
- Find help covers district searches and referrals. Check displayed jurisdiction and contact details before travel. The location calculation stays on the device.
- NYAYA_TEST_PORT overrides the test URL for the individual Python browser, speech, accuracy and performance scripts and verify.mjs. Default 8086. The suite allocates its own ports. NYAYA_DB_PASSWORD is supplied to local processes by database.ps1. Keep the encrypted project credentials under the Windows profile private. No credentials belong in a commit.

## Optional Gemini access

Ollama remains the default. To enable the per-message Gemini checkbox, set GEMINI_API_KEY and GEMINI_MODEL in the Git-ignored backend/.env file (one NAME=value pair per line) or in the backend process environment before launching the server. Use an available Gemini model ID that supports generateContent. Keep the key out of Git, frontend code and screenshots. Restart the backend and refresh the page after changing these variables.

The checkbox resets on send. A cloud request includes the current question and retrieved public text, or only the public provision for direct translation. Previous messages are excluded. Avoid personal information. Transport failures fall back to Ollama. A source-only response can be returned if generation times out or fails validation. Verified answers and emergency routing stay local.

Short direct lookups can return the English source immediately. For short local provision summaries in Indian languages, expand the linked provision to check its original wording, conditions and exceptions. The server caches up to 64 short public provision summaries in memory so Roman Telugu can reuse them. Dictation records up to 60 seconds in the browser and transcribes locally with Whisper. The app passes PCM audio in memory and does not save recordings. Transcript text is editable before submission. New chat stops dictation and playback and resets cloud consent. For fresh installations run these commands from the repository root.

```powershell
.\.venv\Scripts\python.exe -m pip install faster-whisper==1.2.1
.\.venv\Scripts\python.exe -c "from huggingface_hub import snapshot_download; snapshot_download('Systran/faster-whisper-small', local_dir='.venv/whisper-small', allow_patterns=['config.json','tokenizer.json','vocabulary.txt','model.bin'])"
```

Use Chrome on localhost, allow microphone access and click Stop when finished. The draft form also accepts short audio files when recording is blocked.

## Optional Java regression checks

Run after the build in PowerShell 7. The provider test uses a mock local server on port 18743 and needs no cloud key.

```powershell
New-Item -ItemType Directory -Force .venv\check | Out-Null
Push-Location .venv
try { jar xf ..\backend\target\nyaya-1.0.jar BOOT-INF } finally { Pop-Location }
$cp = "backend/target/classes;.venv/BOOT-INF/lib/*"
javac -proc:none -encoding UTF-8 -cp $cp -d .venv/check evaluation/ProviderTest.java evaluation/SafetyTest.java
java -ea -cp "$cp;.venv/check" nyaya.SafetyTest
$env:NYAYA_CHAT_PORT = "18743"
try { java -ea -cp "$cp;.venv/check" nyaya.ProviderTest } finally { $env:NYAYA_CHAT_PORT=$null }
```
