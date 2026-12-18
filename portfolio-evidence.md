# Portfolio evidence index — v0.4

This is an independently authored synthetic demonstration. Use the table to navigate the mechanisms, rather than infer that original enterprise implementations were copied.

| Engineering area | Inspect | Evidence / qualification |
|---|---|---|
| Agent skill packs and context engineering | skill-registry.ts, core guidance, knowledge.ts | Versioned descriptors; selected reference chunks and evidence IDs |
| Agent tool orchestration | workflow.ts, lab.test.ts | Tool routing, allowlist, finite budget, tool output, critic checks, explicit approval and read-back |
| Model integration | workflow.ts, agent-platform.ts | Local fake HTTP provider test; actual external provider optional, not performed |
| Agent evaluation | toolkit.test.ts, platform.test.ts, lab.test.ts | Scope rejection, stale plan, tampering, retry and actual local API round trips |
| Domain specification & UI DSL | toolkit.ts, schema-studio.ts | Parsing, symbol resolution, schema relationships, action syntax, localization completeness |
| Widget and service engineering | platform.*, lab.*, dashboard.*, server.ts | Browser views, JSON APIs, state, validation and business widgets |
| Advanced relational SQL | commerce.ts, store.ts | Trigger-driven parent-child recalculation, atomic events, move/delete, rollback |
| SQL Server Service Broker | service-broker-demo.sql | Original illustrative SQL Server script, not deployed to a SQL Server instance |
| Async request service | async-jobs.ts | Idempotency, lease/release, stale worker rejection, backoff, dead letters |
| Integrations | store.ts, workflow.ts | Transactional outbox plus verified synthetic remote, not a live vendor connector |
| CPM / resource constrained scheduling | planning.ts, portfolio-planning.ts | CPM slack, priority and dependency scheduling, reserve, locked capacity, multi-project calendars |
| Decision intelligence & KPI | portfolio-planning.ts, lab.js | Forecast runs and editable what-if scenarios, per-project feasibility & utilization |
| Delivery quality | package.json, tests | Native Node test suite, no installation of dependencies |

## Intentional boundaries

- No copied commercial source, customer records, credentials, internal endpoint names or deployment environments.
- No claim of production-ready security, real vendor SDK compatibility, model quality or vector RAG.
- Scheduling is a deterministic heuristic; TCS was interpreted as generic deadline/capacity constraint scheduling, not a claim about a proprietary algorithm.
- No arbitrary code execution by an LLM; approval is limited to a specific local synthetic action.
- Architecture is derived from high-level transferable patterns. This document does not assert an exhaustive inspection of all private repositories.
