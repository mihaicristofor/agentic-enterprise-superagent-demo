# Portfolio architecture notes

## Transfer of experience, not source code

The portfolio synthesizes three independent architectural families observed in private work:
1. Enterprise customization projects with form DSL, frontend widgets, data-access modules and deployment tooling.
2. Integration services with API/client layers, database adapters, scheduled synchronization, lock/status management and diagnostic logs.
3. Full-stack contact operations with inbox, reporting, identity, audit, AI-related modules, frontend/backend separation and CI/test structure.

The source projects are not distributed. No customer names, data, endpoints, credentials, vendor binaries, configuration or repository history is included. This is a new local reference system with fictional workflows.

## Application boundaries

- Browser presentation is separate from application operations; all state changes go through JSON API endpoints.
- The SQLite store owns data validation, transactions and revision checks.
- Proposals do not mutate business records. Approval binds to an exact proposal and original revision.
- Applying an approved change and enqueueing integration work occur in one transaction.
- Worker retries are bounded, with explicit delivery, retry and dead states; the mock adapter is verified by read-back.
- Quote calculation uses integer cents and basis points. It is an illustrative commercial widget.
- The original agent skill toolkit demonstrates domain routing and deterministic validation as a separate inspectable component. A future step would connect real LLM planner and reviewer adapters to the app through a controlled contract.

## Deliberate limitations

This app is not a production SaaS, remote integration server, Java application or real commercial CRM. It is single-process, local-only, lacks production authentication/authorization, and uses deterministic proposals. No real messaging provider, external API, model inference or SQL Server is contacted. The SQL Server Service Broker example is a standalone illustrative script, not deployed or verified against SQL Server. Tests cover the synthetic application and not the original private systems.
