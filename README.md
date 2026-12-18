# Enterprise Agentic AI Platform

**An executable portfolio workbench for agentic software engineering, enterprise integration and decision intelligence.**

Public demonstration of transferable engineering patterns: specialist skill packs, context routing, governed artifact generation, asynchronous database triggers, integration workers and resource-aware project scheduling. All code and records are synthetic, newly authored for this demonstration, rather than a publication of commercial source code.

## Run locally

Requires Node.js 24+; no npm dependencies.

```sh
npm test
npm start
# http://127.0.0.1:3000
```

Open the workbench, generate a reviewed integration plan, inspect the seven specialist artifacts and the CPM/resource forecast, then approve the exact plan. Open **Service operations** to exercise inbox, case assignment, escalation approvals, trigger-produced outbox, failure/retry, remote read-back and the quote widget. SQLite data persists in `enterprise-demo.sqlite`; use `DEMO_DB=:memory:` for ephemeral runs.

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
| Skill engineering & versioning | Seven specialist descriptors in `skill-registry.ts`, original three detailed skill packs |
| Context engineering / retrieval | Keyword-ranked skill context (not vector RAG), selective context loading in toolkit |
| Agentic engineering & governance | Specialist artifact pipeline, independent injectable reviewer, exact-plan approval, stored run and audit |
| TypeScript / JavaScript / DSL | Node API, browser widgets, typed contracts, validated form parser and symbol resolution |
| SQL & asynchronous triggers | SQLite AFTER UPDATE trigger, transactional outbox, rollback, multi-row and retry tests; illustrative SQL Server Broker SEND trigger |
| Enterprise integration | REST routes, synthetic adapter, retry budget, idempotency, remote read-back |
| MCP / tool calling | Experimental read-only legacy stdio gateway with three tools (list skills, retrieve context, forecast capacity) |
| Project scheduling & decision intelligence | CPM forward/backward pass, slack, resource/skill calendars with daily reserve, dependency and priority scheduling, deadline feasibility and alternative staffing |
| Analytics | Forecast ledger, utilization, workday comparison, operational KPIs, history |
| Human-in-the-loop | Exact fingerprint approval, stale case revision checks and replay-safe state transitions |
| Full-stack | Two browser workspaces, local Node server, SQLite persistence, API integration tests |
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

Run `npm test`: 62 tests covering the toolkit, domain service, scheduler, context selection, approvals, trigger, HTTP flow and MCP subset. Browser JavaScript syntax checked; no visual browser automation available in the development environment. The app binds to loopback; **not production authentication or authorization**. The original workbench artifacts are fixed synthetic templates, not autonomous arbitrary application generation; approval there persists a validated manifest, not generated code. The new lab executes a bounded set of real local tools and an explicit approved case action. The running service desk independently demonstrates real local business state changes. No real CRM/ERP endpoints, commercial SDK, original private code, customer records or secrets are part of the demo. This is a portfolio reconstruction, not evidence that every private project has been reproduced.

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
