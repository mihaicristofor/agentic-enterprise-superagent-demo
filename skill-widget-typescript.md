---
name: widget-typescript
description: Bind a UI action to an explicit typed application command.
---
# TypeScript / JavaScript widget skill

Use the supplied typed command contract. Normalize UI inputs and handle failures without
claiming success before the adapter confirms it. Keep domain logic in the application
service, not in the rendering component. A widget must reference an existing action,
and the action must use fields available in the synthetic project schema.
