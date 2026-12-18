# Agentic Enterprise Superagent — Portfolio Demonstration

A synthetic, executable reconstruction of engineering patterns from a private enterprise agent skill kit, designed for professional portfolio review. The domain model, implementation, docs and examples in this repository were written specifically for public demonstration; they do not contain original commercial implementation, customer configuration, binary SDKs, internal paths or Git history.

## Full-stack enterprise workbench (v0.2)

The toolkit now accompanies a runnable local application inspired by several different private project families: embedded enterprise widgets, database and REST integration services, and a multi-module contact-center application. Every implementation here is newly written and uses fictional records.

- Service-desk inbox and Kanban widget with search and operator assignment.
- REST server with schema and input checks, SQLite persistence, optimistic concurrency and audit logs.
- Deterministic escalation proposal, explicit operator approval and transactional outbox.
- Integration worker with retry budget, dead-letter status, idempotent approval and mock remote read-back.
- Quote widget with integer-cent arithmetic and bounded discount input.
- Responsive browser UI and HTTP integration tests.

```sh
npm start
# Open http://127.0.0.1:3000
```

Set `DEMO_DB=:memory:` for ephemeral storage, or choose a local SQLite filename. The server binds to loopback only. No account, external API, commercial platform or license is required. Do not expose it on a network: demonstration approval is not authentication.

```mermaid
flowchart LR
  UI[Inbox / Kanban / quote widgets] --> API[HTTP API]
  API --> STORE[(SQLite)]
  API --> APPROVAL[Proposal and approval]
  APPROVAL --> STORE
  STORE --> OUTBOX[Transactional outbox]
  OUTBOX --> WORKER[Bounded retry worker]
  WORKER --> MOCK[Mock external system]
  WORKER --> AUDIT[Audit and reporting]
```

## Engineering capabilities

| Capability | Demonstrated by |
|---|---|
| Agent skill engineering and context selection | Three modular skills; explicit routing and selective loading |
| Agentic software engineering | Planner/reviewer interfaces, full requirement coverage, project gates, reusable patterns |
| JavaScript / TypeScript | Dependency-free typed harness, event contracts, tests, Node.js CLI |
| Domain-specific languages | A synthetic form grammar with parsing and symbol resolution |
| Advanced SQL Server / Service Broker | Illustrative message contract, services, queues, transactional consumer, deduplication |
| Validation and governance | Separate review, exact-plan approval, revision checks, read-back, audit trace |
| Reliability | Simulated duplicate delivery, rollback and retry; cross-domain consistency tests |

```mermaid
flowchart TD
  A[Business request] --> B[Intent and project gate]
  B --> C[Select domain context]
  C --> D[Planner]
  D --> E[Validate DSL and contracts]
  E --> F[Independent reviewer]
  F --> G[Human approval]
  G --> H[Mock workspace]
  H --> I[Read-back and trace]
  H --> J[Typed event consumer]
  J --> K[Deduplication and rollback]
```

## Quick start

Node.js 24+; no npm dependencies, accounts, API credentials or network calls.

```sh
npm test
npm run demo
# or npm start for the full-stack workbench
```

The CLI prints a proposed change to a fictional Case form. Paste the displayed
fingerprint to accept the exact plan; it then mutates mock state and exercises
duplicate event handling.

## Layout

- `control-plane.md`: global operational rules
- `skill-*.md`: UI DSL, TypeScript widget contracts, SQL automation
- `reuse-catalog.md` and `playbook-case-escalation.md`: solution selection and cross-domain workflow
- `toolkit.ts`: executable orchestration, parser, validator and synthetic adapter
- `escalation.ts`: fictional service-desk scenario
- `service-broker-demo.sql`: separate SQL Server Service Broker illustration
- `toolkit.test.ts`: automated offline regression tests
- `store.ts`: SQLite domain service, state transitions, approvals, outbox, quote math
- `server.ts`: HTTP API and static UI hosting
- `dashboard.html`, `dashboard.css`, `dashboard.js`: responsive web widgets and API interactions
- `enterprise.test.ts`: database/domain tests and a live local HTTP API test

Run `npm test`: 28 automated tests across the toolkit and enterprise workbench.

## Scope and limitations

The planner and independent reviewer are injectable callbacks with deterministic fixtures for this demo.
It is not a running LLM or a proprietary platform clone. Its TypeScript/JavaScript
interfaces are designed for agent integration, but no Claude/Codex API is called.
Node executes TypeScript using native type stripping; no separate static type checker was run.
The SQL example is illustrative and has not been executed against SQL Server. There is no live
Service Broker integration, MCP server, vendor DSL parser, CRM connection or production
deployment. The in-memory adapter and approval fingerprint are not enterprise security controls.
The mock route validates UI, widget and event consistency; it does not deploy a web widget
or perform a SQL migration. The tests validate the synthetic project, not the original
commercial codebase or real model performance.

The aim is to exhibit transferable engineering decisions in an inspectable, runnable artifact,
not disclose proprietary software or claim unverified production outcomes.
