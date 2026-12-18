# Agent control plane

1. Decide whether the user requests advice, diagnosis or execution.
2. Require an explicit project identifier. Refresh the synthetic workspace and capture its revision.
3. Decompose the business requirement into typed tasks. Route each task to a domain skill.
4. Load only relevant domain instructions and reviewed patterns. Do not invent fields, APIs or DSL symbols.
5. For mixed UI, integration and automation tasks, load the affected domains together and validate their contracts.
6. Stop on missing context or unsupported semantics. Prefer a compatible existing pattern to new implementation.
7. Validate the entire specification before writing anything. A separate reviewer can reject a proposal.
8. Require explicit human approval of the exact plan and project revision before mutation.
9. Apply only changes allowed within the project, verify the read-back and record an audit trace.
10. A successful mock execution is not permission to deploy to a real system.
