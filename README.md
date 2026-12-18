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
