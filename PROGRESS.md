# Nyaya Assist • Local integration status

17 December 2026. This supersedes the implementation status in Nyaya-Assist-Review.md. The local account and chat workflow runs end to end. Legal accuracy has not been established.

## Run on this laptop

Open [Nyaya Assist](http://127.0.0.1:8086/). Use the same hostname consistently because localhost and 127.0.0.1 have separate browser cookies. The app is already built. After a laptop restart open PowerShell in C:\Nayaya Assist and run:

```powershell
.\start.ps1
```

Keep the terminal running. For changes, run .\build.ps1, stop the current Nyaya Java process and restart .\start.ps1. For live frontend changes run npm.cmd run dev with the API running. Vite proxies /api to 8086. Do not serve the dist folder alone.

- React + TypeScript → Spring Boot 3.5.15 + JDBC → PostgreSQL 19, nyaya database, nyaya_app role, 127.0.0.1 port 55432.
- Ollama on port 11434 with qwen3.5:4b via the local chat HTTP endpoint. No cloud AI key. The app calls loopback. Ollama itself was observed listening on the IPv6 wildcard address. Check its network exposure and firewall before using on shared networks.
- Separate PostgreSQL data directory under %LOCALAPPDATA%\NyayaAssist\pg19. The two existing PostgreSQL instances are unchanged. Windows user-bound encrypted credential files sit outside the project in the parent folder. Preserve these files. Database chat text itself is not encrypted by the application.
- database.ps1 starts the dedicated cluster on demand. It is not a Windows startup service. After stopping the backend, stop only this cluster with & "C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe" -D "$env:LOCALAPPDATA\NyayaAssist\pg19" stop.

## End-to-end checklist

- [x] Build frontend, serve assets and API together, proxy in development.
- [x] Initialize local database, role, schema and indexes. Tables are accounts, sessions, chats and messages.
- [x] Register, validate unique email and hash passwords with salted PBKDF2. Save the one-time recovery code privately. There is no email provider.
- [x] Login, remember me, HttpOnly SameSite cookie, logout, rotate recovery code and revoke old sessions on reset.
- [x] Guest chat and signed-in multi-turn chat using real Ollama inference. No fabricated responses or seeded conversations.
- [x] Opt in to saving before the first message. Reopen from Chat history, search titles, rename and delete. Unsaved conversations are held in the current workspace.
- [x] Manual complaint editor, copy and browser print/PDF, official links, map search and browser speech playback controls. Speech depends on installed voices.
- [x] Browser test of registration → logout → login → save chat → reload → reopen → logout. API checks include wrong password, duplicate account, cross-account protection, recovery code reuse rejection, cascading message deletion and one Telugu emergency phrase. Temporary test accounts removed.
- [x] Repeat integration tests with the backend running using the following commands. These create unique temporary accounts and remove only their own records.

```powershell
. .\database.ps1
node verify.mjs
```

## Legal retrieval delivered

- [x] 555 indexed documents, 13,070 entries and 15,048 vectors, with all 549 state catalogue records represented. See [manifest](legal/manifest.json) and [setup and tests](LEGAL-RAG.md).
- [x] pgvector 1.0.0 in the project's PostgreSQL 19 nyaya database, Ollama all-minilm:22m embeddings, hybrid retrieval and Qwen generation.
- [x] MCP stdio server and Spring client, source drawer, direct official PDF links, limited no-match response and digest-bound safeguards for three lead provisions.
- [x] 33 retrieval checks, full ID and digest coverage, sampled source lookups and altered-text rejection checks, app integration suite, browser source expansion and live Qwen check.

## Remaining work in priority order

1. **Legal evidence** — review the selected snapshots against current amendments and transition rules. Check reuse rights before publication. Review OCR, archive checksum discrepancies and state amendments. Add subordinate rules and verified authority records. No fine-tuning has occurred.
2. **Retrieval** — expand coverage, improve follow-up handling and evaluate claim-by-claim support and abstention. Matching source text cannot establish the accuracy of a generated interpretation.
3. **Language and safety** — expand native-speaker and legal review beyond the small [multilingual benchmark](evaluation/REPORT.md). Roman Telugu generation uses a Telugu answer and local transliteration. Auto detection is heuristic. Use Reply in to override it.
4. **Citizen workflow** — connect locally processed speech input, test Telugu playback, verify contact directory and jurisdiction routing, generate editable evidence-grounded complaint drafts. No automatic submission.
5. **Deployment** — verify email ownership if required, strengthen abuse controls, configure HTTPS and secure cookies, privacy and retention policy, encrypted backups, restore tests and account deletion. Review Ollama exposure. Keep local until these are ready.
6. **Release checks** — automated browser regression suite, accessible mobile testing, failure and concurrency tests, model latency and citation metrics, reviewed hackathon demo cases.

Do not enter real case details into this development build. It provides experimental AI text, not verified legal advice.



## Multilingual RAG audit

See [100-case audit](evaluation/AUDIT.md) for actual model failure cases and timings. Previous topic-specific answers were removed. Do not use this experimental generator as a sole source of legal advice.
