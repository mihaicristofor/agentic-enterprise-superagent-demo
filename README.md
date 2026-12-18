# Agentic AI Solution Engineering Platform

**Knowledge-driven agentic solution engineering — procedural RAG, context engineering, specialist orchestration, evaluation and governed execution.**

This portfolio implements a bounded AI architecture inspired by general patterns from established enterprise engineering systems. All public knowledge cards, data and implementation are newly written synthetic examples. It contains no production code, vendor knowledge base, customer data or credentials.

## v1.0 — Agentic solution engine (start here)

Run `npm test` and `npm start` with Node.js 24+. Open http://127.0.0.1:3000. The primary interface is now the agent workspace. The former workbench remains at `/workbench`, and the enterprise execution examples are available through the tool lab, customization studio and operations.

### What the engine actually runs

- **Knowledge engineering:** 50 original procedural cards, 11 specialist skill domains, explicit rule-to-skill mappings and linked prerequisite knowledge. The corpus contains decision rules, procedures, verification criteria and cross-domain references, not just free-form prompts.
- **Agentic retrieval:** query decomposition, BM25-style lexical ranking with controlled synonym expansion, title/tag coverage reranking, score cutoff, source provenance and corrective graph loading to cover required procedures. Optional real embeddings combine cosine similarity with lexical scores. No neural reranker is claimed.
- **Document ingestion:** per-workspace plain-text ingestion, stable source/version/chunk IDs, overlap chunking, latest-version retrieval, optional embedding search and role-filtered context. Imported content is untrusted reference data, not policy. No files are sent to a provider unless model/embedding modes are explicitly enabled; use synthetic data only.
- **Context engineering:** role capsules, required procedural references, scoped supplementary document snippets, reviewed dependency handoffs and approved experience. Context character budget is enforced independently of the LLM; this is not a measured model token budget.
- **Agentic architecture:** a solution architect derives a dependency DAG from retrieved skills. Ready independent packages run concurrently (maximum three); dependent packages receive only accepted predecessor handoffs. An optional LLM can propose additional queries, select role-owned procedures, request a second search and call narrow read-only fixture tools.
- **Evaluation and correction:** an independent code reviewer validates role ownership, evidence IDs, duplicate references and mandatory procedure coverage. In model mode a separate reviewer call may also reject; neither model can bypass deterministic checks. Failed work receives specific feedback and up to two repair rounds; exhaustion blocks its dependents. Evaluation does not certify semantic entailment, factual correctness, or actual implementation of the design.
- **Governed experience:** exact reviewed artifact fingerprint, explicit demo human-reviewer action, optimistic workspace revision, transactionally persisted approved design and read-back. Unapproved and foreign-workspace memory is excluded. No framework grants external production access.
- **Observability:** persisted query results, corrective graph loads, context IDs and sizes, package dispatch waves, tool results, reviews, model-call counts and approval/read-back. A fixed 10-query retrieval fixture reports recall and precision among returned top-five candidates; these are synthetic tests, not externally validated scores.

### Run offline or with an LLM

Default is an offline deterministic policy engine. It does execute retrieval, dependency planning, bounded orchestration, context construction, structural validation, tool fixtures and persistence, but **does not claim to run separate LLMs in offline mode**. Model mode calls distinct architect, worker and reviewer roles through an operator-configured chat-completions-compatible provider (same configured model, separate prompts). Each run permits at most 60 model calls and three concurrent workers.

```sh
AGENT_LLM=1 LLM_ENDPOINT=https://YOUR_PROVIDER_CHAT_ENDPOINT LLM_MODEL=YOUR_MODEL LLM_API_KEY=YOUR_KEY npm start
# optional vector retrieval, set these in the environment as well:
# AGENT_EMBEDDINGS=1 EMBEDDING_ENDPOINT=https://YOUR_PROVIDER_EMBEDDING_ENDPOINT EMBEDDING_MODEL=YOUR_EMBEDDING_MODEL
```

The optional model and embedding adapters are tested against an injected fixture and a local HTTP provider simulation, not against a paid or production model. No credentials are built into the repository. Workspace selection and reviewer label are demo identities, not authentication. Run on loopback only; do not expose to untrusted users. The older execution examples remain useful as agent tools, but most are not automatically invoked end-to-end from this new design engine.

### Source map

| Competency | Executable evidence |
|---|---|
| Procedural knowledge graph, retrieval and skill routing | `agent-knowledge.ts` |
| Document ingest, chunking, versioning and scoped retrieval | `agent-documents.ts` |
| Agent harness, role-specific context, DAG, parallel workers, tool gateway, critic, repair and memory | `agent-engine.ts` |
| Retrieval evaluation | `agent-eval.ts` |
| Regression and adversarial tests | `agent-engine.test.ts` |
| Interactive trace and knowledge explorer | `agent-workspace.html`, `agent-workspace.js`, `agent-workspace.css` |

### Reproducible verification

`npm test` runs 86 regression tests across the new engine and retained enterprise modules. The new tests explicitly verify dependency graph integrity, corpus query ranking and abstention, injected vector search, malformed provider outputs, scoped document ingestion and versioning, workspace isolation, stale approval, separate review and repair, capped concurrency, tool denial under adversarial input, additional retrieval, and local HTTP model/embedding adapters. Actual LLM outcome quality and production deployment remain unverified.

---

## Run locally

Requires Node.js 24+; no npm dependencies.

```sh
npm test
npm start
# http://127.0.0.1:3000
```

Open the integration workbench at `/workbench`, generate a reviewed integration plan, inspect the seven specialist artifacts and the CPM/resource forecast, then approve the exact plan. Open **Service operations** to exercise inbox, case assignment, escalation approvals, trigger-produced outbox, failure/retry, remote read-back and the quote widget. SQLite data persists in `enterprise-demo.sqlite`; use `DEMO_DB=:memory:` for ephemeral runs.

## v0.5 — tenant-scoped customization studio

Open **Customization studio** at `/studio`. This original synthetic implementation brings together two complementary patterns: specification-driven enterprise customization and a centrally governed, context-selective application runtime.

1. In anonymous mode, resolve a greeting or business requirement. The decision layer restricts initial context; protected application access requires a selected local demo identity.
2. Select `north-engineer`. Edit the structured specification: canonical object, test environment, precise form/group, field type, required/read-only constraints, bilingual labels, relationship, widget access mode and asynchronous change capture.
3. Compile the requirement. Invalid or ambiguous input halts before a plan is written. Advice/diagnosis generates an inspection-only preview; execute generates a stored versioned plan. Inspect selected skill packs, traceability matrix, generated SQL preview, UI metadata, language catalog, widget, typed query and event contracts.
4. Switch to `north-reviewer`, approve structural review and explicitly publish the same fingerprint. The server independently recompiles, verifies the source revision, stores an immutable artifact snapshot and checks read-back and the database-triggered release event.
5. Switch back to `north-engineer`. The newly published field appears in a metadata-driven sample editor. Enter a value to exercise type/required rules, optimistic concurrency and tenant-scoped persistence. For optional asynchronous fields, insert/update/delete create before/after events in the database queue. Switch to `south-engineer` to see an independent workspace.

The 16 skill descriptors are selected by dependency and requirement, rather than loaded indiscriminately. The deterministic compiler and structural critic are executable; the demonstration does not claim that 16 independent LLM agents ran. The SQL Server migration, widget/API and relationship definitions are generated contracts, not actual vendor deployment. The local sample editor executes field-level validation and persistence; its queue captures events, while the separate Agent lab demonstrates leased delivery/retry. The fake identities deliberately model capability boundaries, **not real authentication**. The pre-existing operations demo is not tenant-isolated. No production data, private artifacts, vendor DSL or proprietary code is published.

See `customization.test.ts` for ambiguity stops, read-only intent, conditional generation, role/tenant isolation, approval sequencing, integrity, stale revision, read-back, release events, typed field execution, asynchronous I/U/D triggers, and HTTP integration.

## v0.4 — execution and decision-intelligence lab
Visit **Agent lab** at `/lab` alongside the original workbench and service operations. The lab adds working modules, not just documentation:

- **Agent runtime:** requirement-dependent specialist routing; executes approved read-only tool types, records tool results and timings, retains evidence IDs, provides structural critic checks and waits for exact approval. An explicitly selected case escalation then changes the SQLite case, verifies revision and priority, confirms the asynchronous trigger event, and records the result. Replays are idempotent and stale revisions are rejected.
- **Knowledge engine:** ten original, generic reference chunks; weighted lexical cosine retrieval with stable evidence IDs, character budget, ranking and no-match behavior. This is the retrieval layer for grounded context; it is not neural semantic search or a complete generative RAG system.
- **Portfolio planner:** editable multi-project scenario, priority/weight, per-resource skill eligibility, individual unavailable days, reserve, not-before constraints, locked allocations, dependencies, CPM, unscheduled effort and per-project finish forecasts.
- **SQL commerce studio:** actual SQLite insert/update/delete triggers recalculate parent totals, including movement between two parents, emit audit events and roll back atomically. Integer-cent arithmetic.
- **Schema contract studio:** entity/field/reference checks, form-action name validation, locale coverage and a generated SQL Server DDL preview for an original generic contract. This is not a vendor DSL or a full migration engine; action identifiers are syntax-validated, not linked to an action registry.
- **Durable async request engine:** stable idempotency keys, leased claims, stale-token rejection, bounded attempts, exponential backoff, crash recovery and dead-letter status. The effect is synthetic and stored atomically; external delivery is not claimed.
- **Optional model-assisted routing:** set `LLM_WORKFLOW=1` in addition to the model endpoint configuration. The model may suggest only the four allowlisted *read* tools, and validation preserves the deterministic baseline. No model can authorize a write. The HTTP adapter has been exercised against a local fake provider; no external LLM was used.

Run the included tests to verify the behavior. The lab makes no network requests unless the operator opts into the model configuration. No private code or data is included.

## Capability-to-evidence map

| Competency | Executable evidence |
|---|---|
| Skill engineering & versioning | 16 customization packs in `customization.ts`, seven specialist descriptors in `skill-registry.ts`, original three detailed skill packs |
| Context engineering / retrieval | Keyword-ranked skill context (not vector RAG), selective context loading in toolkit |
| Agentic engineering & governance | Specialist artifact pipeline, independent injectable reviewer, exact-plan approval, stored run and audit |
| TypeScript / JavaScript / DSL | Node API, browser widgets, typed contracts, validated form parser and symbol resolution |
| SQL & asynchronous triggers | SQLite AFTER UPDATE trigger, transactional outbox, rollback, multi-row and retry tests; illustrative SQL Server Broker SEND trigger |
| Enterprise integration | REST routes, synthetic adapter, retry budget, idempotency, remote read-back |
| MCP / tool calling | Experimental read-only legacy stdio gateway with three tools (list skills, retrieve context, forecast capacity) |
| Project scheduling & decision intelligence | CPM forward/backward pass, slack, resource/skill calendars with daily reserve, dependency and priority scheduling, deadline feasibility and alternative staffing |
| Analytics | Forecast ledger, utilization, workday comparison, operational KPIs, history |
| Human-in-the-loop | Exact fingerprint approval, stale case revision checks and replay-safe state transitions |
| Full-stack | Five browser workspaces, local Node server, SQLite persistence, API integration tests |
| Reliability | Validation, audit, rollback, retry/dead letter, deterministic tests |

## Architecture

```mermaid
flowchart TD
 UI[Agent workbench] --> API[Local REST API]
 API --> R[Skill registry and context retrieval]
 R --> A[Specialist artifact templates]
 A --> Q[Structural quality gate]
 Q --> H[Human approval fingerprint]
 H --> DB[(SQLite run and manifest)]
 API --> P[CPM and resource scheduler]
 MCP[Read-only MCP gateway] --> R
 MCP --> P
 O[Service operations] --> API
 API --> C[Case transaction]
 C --> T[Database trigger]
 T --> OB[(Transactional outbox)]
 OB --> W[Worker with bounded retry]
 W --> X[Mock remote adapter]
 W --> AUD[Audit]
```

## Model integration

By default, the platform is deterministic and offline. Optionally configure a chat-completions-compatible provider using `LLM_ENDPOINT` (full endpoint URL), `LLM_MODEL`, and `LLM_API_KEY` (if required) in the process environment. The optional model receives the synthetic request and selected reference context and returns **advisory text only**. Never include confidential inputs. The provider endpoint is operator-configured, not user-selectable. No arbitrary model code is executed; the validated templates and approval decision remain independent of model output.

The adapter was tested using an injected fixture, not a live paid provider.

## Read-only tool integration

`npm run mcp` runs a minimal legacy MCP (2025-11-25) newline-delimited JSON-RPC stdio demonstration. It supports initialize, ping, tools/list and tools/call for three read-only tools. External MCP client interoperability and newer protocol versions are not certified or tested. Example config for a legacy stdio host: command `node`, args `["/absolute/path/to/repository/mcp-stdio.ts"]`. No privileged actions are exposed.

## Scheduling

The sample contains 6 dependent tasks, 62 effort-hours, named specialist roles and 2h/day reserve per resource. CPM reports an unconstrained critical path of 42 effort-hours. Resource-levelled baseline is 9 workdays and the added engineer scenario is 7 workdays. The baseline cannot meet a 7-workday deadline; the tool reports unfinished work rather than silently overflowing capacity. The current scheduler uses integer workday buckets, deterministic priorities and conservative next-day dependency handoff; it is a heuristic, not a globally optimal solver. Deadline-constrained scheduling is a demonstration, not a reproduction of any proprietary TCS implementation.

## Asynchronous database triggers

The SQLite trigger enqueues a synthetic case event atomically when priority changes to high. The worker runs separately and enforces a three-attempt budget. A rolled-back business change leaves no queued event. `service-broker-demo.sql` illustrates a distinct request table, multi-row AFTER INSERT trigger, Service Broker SEND, transactional RECEIVE and idempotent handling; use only in an empty disposable SQL Server database. SQL Server execution, activation, sender-side cleanup, deployment permissions and poison-message policy are not implemented/tested against SQL Server.

## Verification and limitations

Run `npm test`: 86 tests covering the toolkit, domain service, scheduler, context selection, approvals, trigger, HTTP flow and MCP subset. Browser JavaScript syntax checked; no visual browser automation available in the development environment. The app binds to loopback; **not production authentication or authorization**. The original workbench artifacts are fixed synthetic templates, not autonomous arbitrary application generation; approval there persists a validated manifest, not generated code. The new lab executes a bounded set of real local tools and an explicit approved case action. The running service desk independently demonstrates real local business state changes. No real CRM/ERP endpoints, commercial SDK, original private code, customer records or secrets are part of the demo. This is a portfolio reconstruction, not evidence that every private project has been reproduced.

## Layout

- `workflow.ts`, `knowledge.ts`, `portfolio-planning.ts`, `commerce.ts`, `schema-studio.ts`, `async-jobs.ts`: executable specialist tool pipeline, retrieval, constrained multi-project planning, aggregate triggers, contract validation and durable jobs
- `lab.html`, `lab.js`, `lab.test.ts`: interactive lab and regression suite
- `agent-platform.ts`, `skill-registry.ts`, `planning.ts`: solution proposal, context and scheduling
- `platform.html`, `platform.js`, `platform.css`: agent workbench
- `mcp-stdio.ts`: read-only tool gateway
- `store.ts`, `server.ts`, `dashboard.*`: persistent service operations
- `toolkit.ts`, `skill-*.md`, `control-plane.md`, `reuse-catalog.md`: reusable agent skill toolkit
- `service-broker-demo.sql`: illustrative SQL Server asynchronous message processing
- `*.test.ts`: executable regression and HTTP tests
