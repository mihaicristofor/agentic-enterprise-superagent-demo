---
name: ui-dsl
description: Translate a requested user-interface action to the synthetic form DSL.
---
# UI DSL skill

Use the project's declared entity and field definitions. The supported grammar is:
`form <Entity> { field <Identifier>; action <Identifier>; }`.
Every field and action must be declared in the corresponding registry.
Do not invent DSL constructs, modify generated artifacts, or accept incomplete coverage.
Return a candidate source string and let the deterministic parser/linker validate it.
