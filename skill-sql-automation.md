---
name: sql-automation
description: Design an asynchronous database-side event handler.
---
# SQL automation skill

For changes affecting derived business data, prefer a bounded event contract and a
transactional consumer. Validate event identifiers and action references. Store processed
identifiers with the effect in the same transaction. Use parameterized operations,
rollback on failures, and explicit diagnostics. Do not use database credentials or
execute migrations without separate authorization. Offline tests emulate delivery,
deduplication and failure; they do not prove SQL Server behavior.
