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

Short direct lookups can return the English source immediately. The server caches up to 64 short public provision translations in memory so Roman Telugu can reuse them. Dictation records up to 60 seconds in the browser and uses local Whisper Small for English and IndicConformer for Telugu when installed. The app passes PCM audio in memory and does not save recordings. Transcript text is editable before submission. For fresh installations run these commands from the repository root.

```powershell
.\.venv\Scripts\python.exe -m pip install faster-whisper==1.2.1
.\.venv\Scripts\python.exe -c "from huggingface_hub import snapshot_download; snapshot_download('Systran/faster-whisper-small', local_dir='.venv/whisper-small', allow_patterns=['config.json','tokenizer.json','vocabulary.txt','model.bin'])"
```

Use Chrome on localhost and select **Speak in** independently of **Reply in**. Allow microphone access and wait for the recording indicator. Chrome sends short 16 kHz audio previews to the local speech worker, which Spring Boot preloads at startup. Previews may change. Stop runs a second pass on the full recording. Check names, figures and dates before sending. Browsers without the audio worklet fall back to recording until Stop. Optional **Read replies aloud** uses browser speech synthesis and depends on installed voices. Run `.venv\Scripts\python.exe -X utf8 evaluation/live_voice.py` against the running app to test interim and final recognition with a synthetic Chrome microphone. The draft form also accepts short audio files when recording is blocked.

The regression test in evaluation/ProviderTest.java uses a temporary loopback server and a simulated Gemini method. With the local Windows runtime already extracted, run in a separate PowerShell session.

```powershell
$cp = ".venv\runtime\BOOT-INF\classes;.venv\runtime\BOOT-INF\lib\*"
$env:NYAYA_CHAT_PORT = "18743"
javac -proc:none -encoding UTF-8 -cp $cp -d .venv/check evaluation/ProviderTest.java
java -ea -cp "$cp;.venv/check" nyaya.ProviderTest
```

Use JDK 22 for this local runtime. The test does not require an API key.

### Telugu speech recognition

Run `.venv\Scripts\python.exe tools\install_telugu.py` from the project root after installing faster-whisper. Python 3.11+ and ONNX Runtime are required. This verifies or downloads about 493 MB under `.venv/indic-te`. Select Telugu under **Speak in**. Without those files the worker uses Whisper with repetition filtering. Speech recognition stays local. Confirm the transcript, especially names and numbers. The draft language can be selected separately at the final question.

Recognition uses AI4Bharat’s [Telugu IndicConformer](https://huggingface.co/ai4bharat/indicconformer_stt_te_hybrid_ctc_rnnt_large), via [trysem’s CTC ONNX export](https://huggingface.co/trysem/indicconformer-120m-onnx/tree/2ac405dd8149db2f0fe3ee5354163e85a15f09af/te) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Weights are unchanged. The local NumPy frontend implements the export’s documented spectral features and CTC decoding.

To test, pass three mono 16 kHz WAV files to `evaluation/telugu_voice.py` in order, containing “నా సైకిల్ నిన్న దొంగతనానికి గురైంది”, “నేను విశాఖపట్నంలో నివసిస్తున్నాను” and “పోలీసులు నా ఫిర్యాదు తీసుకోలేదు”. This requires Chrome, Playwright and the local app.
