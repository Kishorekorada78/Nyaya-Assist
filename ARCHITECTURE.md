# Nyaya Assist architecture

Nyaya Assist runs on one Windows machine. Spring Boot serves a React application, owns accounts and conversations, and decides when to call a local language model. A Python child process searches a prepared legal library. Both use the same PostgreSQL database. Retrieval-augmented generation (RAG) supplies excerpts at request time without training the model on the library.

## Runtime

```mermaid
flowchart TD
  UI["Browser · React 19 + TypeScript"] -->|"HTTP / and /api/*"| J["Spring Boot 3.5 · Java 21 · 127.0.0.1:8086"]
  J -->|"static files"| D["dist/"]
  J -->|"JDBC · accounts and chats"| DB[("PostgreSQL + pgvector · nyaya · 55432")]
  J -->|"MCP · JSON-RPC over standard input/output"| P["Python 3.12 · FastMCP"]
  P -->|"psycopg · legal search"| DB
  P -->|"POST /api/embed · all-minilm:22m"| O["Ollama · 127.0.0.1:11434"]
  J -->|"POST /api/chat · qwen3.5:4b"| O
```

The browser talks to Spring. Java chooses the tools and builds the prompt. The language model receives text and has no direct database or tool access. Python starts on first legal lookup and needs no HTTP port. During development Vite proxies /api to Spring.

## Code map

| File | Responsibility |
|---|---|
| [main.tsx](src/main.tsx) | React entry point, hash navigation, home page and English/Telugu interface preference |
| [screens.tsx](src/screens.tsx) | Authentication, guest and saved chats, source previews, reply preferences and law library |
| [api.ts](src/api.ts) | Shared fetch wrapper and account state |
| [App.java](backend/src/main/java/nyaya/App.java) | HTTP controller, request checks, credentials, session cookies, ownership checks and JDBC transactions |
| [Model.java](backend/src/main/java/nyaya/Model.java) | Retrieval cache, follow-up handling, evidence selection, prompt construction, Ollama calls and response routing |
| [LegalMcp.java](backend/src/main/java/nyaya/LegalMcp.java) | Starts the virtual-environment Python interpreter, performs the MCP handshake and exchanges JSON-RPC messages |
| [ReplyLanguage.java](backend/src/main/java/nyaya/ReplyLanguage.java) and [TeluguLatin.java](backend/src/main/java/nyaya/TeluguLatin.java) | Language selection, emergency patterns, fallback messages and Telugu transliteration |
| [AnswerCheck.java](backend/src/main/java/nyaya/AnswerCheck.java) | Heuristics for rejecting problematic answers, including reversed exclusions |
| [legal_mcp.py](tools/legal_mcp.py) | Exposes search_laws, get_provision, verify_citation and list_sources |
| [corpus.py](tools/corpus.py) and [topics.py](tools/topics.py) | Source metadata, database and embedding helpers, and subject rules |

## What happens when someone asks a question

1. The UI can request a source preview independently. It sends the question, reply language, save preference and either a chat ID or up to six recent messages to POST /api/chat.
2. Spring validates the trimmed question (1–3,000 characters). For a saved chat it loads history after checking ownership. Otherwise it accepts user and assistant turns from the request.
3. Java resolves the reply language. Emergency patterns return a predefined response immediately. Other questions compete for one generation slot. A busy slot returns HTTP 429.
4. For recognized short follow-ups, Java adds part of the previous user question to the search. Python normalizes terms, expands multilingual aliases and identifies the jurisdiction, law or provision. Explicit references can take a direct lookup path.
5. For hybrid search, MiniLM embeds the query. PostgreSQL combines cosine similarity with English full-text ranking. Python adjusts scores for title overlap, subject rules and section matches. It keeps state searches separate and normally returns up to two records, or one for a state section query.
6. Java checks each excerpt against the indexed text through verify_citation. A mismatch stops processing with HTTP 503. Java compacts the evidence and builds the source list from record metadata.
7. Eligible questions go to Ollama with extracts and a limited history budget of 1,400 characters. The non-streaming request uses a 4,096-token context, up to 128 generated tokens, temperature 0 and a 210-second timeout.
8. Java checks the output, transliterates Telugu when requested and appends source codes, titles, PDF pages and URLs. If signed in with saving enabled, Spring writes the question and reply together in a transaction. The response contains reply, language, route and a chat ID when saved.

| Returned route | Meaning |
|---|---|
| safety | Emergency pattern matched, bypassing retrieval and generation |
| no-match | Search found no suitable evidence |
| reference | Review the sources directly. Triggers include a leading OCR record, oversized evidence, certain omitted provisions or a rejected model response |
| model | Generated answer passed the implemented checks |
| model-transliterated | Telugu output was converted to Latin script |

Preview uses the current question alone. A follow-up can therefore receive different final citations. Citation verification checks stored text. It cannot establish that the law is current, applies to the facts or supports every generated statement.

## HTTP contract

All paths below use the /api prefix.

| Method and path | Purpose |
|---|---|
| GET /me | Current account state |
| POST /register, /login, /forgot, /logout | Registration, sign-in, recovery-code password reset and sign-out |
| GET /chats | Signed-in user's conversation list |
| GET, PATCH, DELETE /chats/{id} | Read messages, rename or delete an owned conversation |
| GET /laws | List indexed sources |
| GET /laws/{code} | Return an indexed provision or HTTP 404 |
| POST /preview | Return top source metadata or an empty object |
| POST /chat | Answer a guest or account question and optionally persist the exchange |

## Storage and access

```mermaid
erDiagram
  accounts ||--o{ sessions : owns
  accounts ||--o{ chats : owns
  chats ||--o{ messages : contains
  legal_sections ||--o{ legal_chunks : supplies
```

| Table | Important fields and behavior |
|---|---|
| accounts | Numeric ID, unique email, name, password and recovery hashes, creation time |
| sessions | Hashed token, account owner and expiry |
| chats | UUID, owner, title and update time, indexed by owner and recency |
| messages | Ordered numeric ID, chat UUID, role and text including appended citations |
| legal_sections | Provision or page code, act, title, body and source metadata |
| legal_chunks | Code, position, excerpt, keyword vector and 384-dimensional embedding |

[schema.sql](backend/src/main/resources/schema.sql) initializes the four application tables on startup. Deletions cascade from account to sessions and chats, and from chat to messages. The legal tables come from a separate import. Saved citations are part of message text, with no relational link to a particular index version.

Passwords use PBKDF2-HMAC-SHA256 with 600,000 iterations. Recovery codes and session tokens use SHA-256 hashes. The nyaya_sid cookie is HttpOnly, SameSite Strict and scoped to /api. Server sessions last 12 hours or 30 days with remember-me. Non-GET API requests require X-Nyaya set to 1. The authentication attempt limit is shared across the process. Guest exchanges stay out of the chat tables. Browser local storage holds language preferences and a session-change signal.

## Preparing the library

```mermaid
flowchart LR
  A["Public PDFs and source metadata"] --> B["Extract provisions or pages · OCR where needed"]
  B --> C["Normalize and chunk text"]
  C --> D["MiniLM embeddings and local caches"]
  D --> E["publish.py · stage and publish"]
  E --> F[("PostgreSQL legal tables")]
  G["Bundled legal-only.dump"] -->|"import-legal.ps1 · initial setup"| F
```

The maintenance tools include download_states.py, pages_state.py, ocr_state.py, state_vectors.py and publish.py. Publication loads staging tables, builds English search vectors and creates a GIN keyword index. Files under legal/ include snapshots, manifests, coverage reports and a SQLite vector cache. Live search reads PostgreSQL.

The [index notes](LEGAL-RAG.md) report **555 documents, 13,070 retrievable records and 15,048 vectors** for the bundled snapshot. Coverage includes the Constitution, BNS, BNSS, Consumer Protection Act, selected Motor Vehicles and Legal Services provisions, and Andhra Pradesh and Telangana collections. These are documented snapshot counts, not a live database measurement.

## Running and maintaining the app

- Follow [START-HERE.md](START-HERE.md) for Windows prerequisites, Python dependencies and model downloads. Run import-legal.ps1 once on a clean installation. It refuses to overwrite an existing legal index.
- Run [start.ps1](start.ps1) for normal use. It invokes database.ps1, checks Ollama and starts the packaged JAR. Runtime files live under %LOCALAPPDATA%\NyayaAssist. Open http://127.0.0.1:8086/.
- [application.properties](backend/src/main/resources/application.properties) sets the loopback address, database URL, five-connection JDBC pool and external dist/ directory. NYAYA_DB_PASSWORD supplies the database credential. NYAYA_MODEL overrides the default chat model.
- For development, npm ci installs dependencies and npm run dev starts Vite. npm run build type-checks and bundles the frontend. [build.ps1](build.ps1) contains the project rebuild steps. Keep dist/ and the packaged JAR aligned with the source.
- Verification entry points include verify.mjs, tools/test_retrieval.py, tools/model_eval.py, tools/LanguageAudit.java and tools/speed_check.py. Recheck retrieval, language behavior and fallback routes after changing the corpus or model.

The deployment targets a single local machine. PostgreSQL is shared by account operations and search. Ollama supplies both embedding and generation. A generation request holds the single slot through retrieval and inference, so concurrent users can receive busy responses even when the database has spare connections.
