# Reusable solution patterns

- UI: explicit form/field/action symbols; parse first, resolve against the schema second.
- Widget: typed events and stable application contracts, with state outside UI rendering.
- DB automation: transactional message consumption, idempotent handlers, error logging
  and an explicit retry or dead-letter policy appropriate to the target system.
- Mixed requests: a UI action and downstream automation must agree on action and entity.
- Validation: reject the complete plan on any uncovered task; no partial deployment.
