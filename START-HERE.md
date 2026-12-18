# Nyaya Assist | Windows setup

Extract the entire archive to a writable folder. Keep the files together. Open PowerShell in the folder containing start.ps1.

## Install once

- Windows x64. 16 GB RAM recommended. CPU inference works.
- PostgreSQL 19 with client tools in C:\Program Files\PostgreSQL\19\bin. Install the matching pgvector extension files for that installation before importing. The original setup used pgvector 1.0.0. A service on port 5432 is separate from the project cluster on port 55432. Use a clean Windows profile without an existing NyayaAssist cluster.
- Java 21 or newer on PATH, Python 3.12 with the py launcher, and Ollama. Start Ollama.
- The ready-built app is included. Rebuilding is optional and uses Node.js/npm, Maven 3.9 and JDK 24 at the location in build.ps1. Run npm ci before rebuilding.

## First run

Run each line in order and stop if a step fails. Internet is required for dependencies and models.

~~~powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install mcp==1.30.0 "psycopg[binary]==3.3.10"
ollama pull all-minilm:22m
ollama pull qwen3.5:4b
.\import-legal.ps1
.\start.ps1
~~~

Open http://127.0.0.1:8086/ in your browser. Create your own account or use guest mode. Keep the terminal open. For future runs start Ollama and run .\start.ps1 only. The import is intentionally one-time and refuses to overwrite existing index tables.

The ZIP includes the legal index and selected public-source snapshots. It does not include the original user's accounts, chat records, passwords, Python environment, installed programs or Ollama models. Passwords are generated locally. For optional document processing tools see tools/requirements.txt and LEGAL-RAG.md. No re-indexing is needed for a normal first run. Evaluation files contain synthetic questions and inaccurate model outputs. This experimental app can give incorrect legal answers. Check the cited sources. Check redistribution permissions before sharing source documents further.
