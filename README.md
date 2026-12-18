# Nyaya Assist

Local legal-information assistant for India with a React frontend, Spring Boot backend, Python MCP tools, PostgreSQL with pgvector and Ollama.

- [Guided drafts and verified answers demo](MC2.md)
- [System architecture](ARCHITECTURE.md)
- [Legal index and retrieval](LEGAL-RAG.md)
- [Benchmark questions](evaluation/gold40.psv) and [measured results](evaluation/mc2-results.json)

## Running from source on Windows

This repository contains source code. The [Windows setup guide](START-HERE.md) describes the packaged distribution. For a fresh clone, build the frontend and Java application and provide the legal index separately. Local credentials, database dumps, PDF copies, model weights and build outputs are excluded.

With Node.js, Maven, JDK 21 or later and Python 3.12 installed, run the following in PowerShell.

```powershell
npm.cmd ci
npm.cmd run build
mvn.cmd -f backend/pom.xml package
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install mcp==1.30.0 "psycopg[binary]==3.3.10" pymupdf
.\.venv\Scripts\python.exe tools/restore_snapshot.py
```

The snapshot tool checks document hashes. It does not restore the PostgreSQL database. Obtain the matching legal-only.dump separately for the packaged import workflow. Follow the PostgreSQL, pgvector, model and first-import steps in [START-HERE.md](START-HERE.md). Run start.ps1 and open http://127.0.0.1:8086/. The Docker branch in start-local.ps1 is for an already provisioned local installation.

For browser tests install Playwright in the virtual environment and use Chrome. See [MC2.md](MC2.md) for test commands and limitations. Automated checks do not establish legal accuracy. Check current law and seek qualified advice before acting.

## Optional Gemini access

Ollama remains the default. To enable the per-message Gemini checkbox, set GEMINI_API_KEY and GEMINI_MODEL in the Git-ignored backend/.env file (one NAME=value pair per line) or in the backend process environment before launching the server. Use an available Gemini model ID that supports generateContent. Keep the key out of Git, frontend code and screenshots. Restart the backend and refresh the page after changing these variables.

The checkbox resets on send. A cloud request includes the current question and retrieved public text, or only the public provision for direct translation. Previous messages are excluded. Avoid personal information. Transport failures fall back to Ollama. A source-only response can be returned if generation times out or fails validation. Verified answers and emergency routing stay local.

Short direct lookups can return the English source immediately. The server caches up to 64 short public provision translations in memory so Roman Telugu can reuse them. Dictation records up to 60 seconds in the browser and transcribes locally with Whisper. The app passes PCM audio in memory and does not save recordings. Transcript text is editable before submission. For fresh installations run these commands from the repository root.

```powershell
.\.venv\Scripts\python.exe -m pip install faster-whisper==1.2.1
.\.venv\Scripts\python.exe -c "from huggingface_hub import snapshot_download; snapshot_download('Systran/faster-whisper-small', local_dir='.venv/whisper-small', allow_patterns=['config.json','tokenizer.json','vocabulary.txt','model.bin'])"
```

Use Chrome on localhost, allow microphone access and click Stop when finished. The draft form also accepts short audio files when recording is blocked.

The regression test in evaluation/ProviderTest.java uses a temporary loopback server and a simulated Gemini method. With the local Windows runtime already extracted, run in a separate PowerShell session.

```powershell
$cp = ".venv\runtime\BOOT-INF\classes;.venv\runtime\BOOT-INF\lib\*"
$env:NYAYA_CHAT_PORT = "18743"
javac -proc:none -encoding UTF-8 -cp $cp -d .venv/check evaluation/ProviderTest.java
java -ea -cp "$cp;.venv/check" nyaya.ProviderTest
```

Use JDK 22 for this local runtime. The test does not require an API key.
