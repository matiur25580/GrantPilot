# M13 — Grant Change Control & Budget Reforecast Governance

## Outcome
Govern post-award changes to scope, milestones, and budget allocations with traceable review and versioned reforecasting.

## Acceptance criteria
- Create tenant-scoped change requests linked to an awarded grant and approved baseline budget/milestones.
- Capture reason, requested scope/milestone/budget deltas, effective date, impact narrative, and secure evidence-reference metadata.
- Validate remaining award ceiling, eligible cost categories, date boundaries, and non-negative allocations.
- Require authorized program and finance review with approve, reject, or rework decisions and mandatory rationale.
- Preserve immutable baseline and approved change versions; compute current plan from the approved version chain only.
- Prevent overlapping or stale concurrent approvals; record append-only actor-attributed audit events.
- Provide bounded change register, version comparison, budget impact view, and tests for ceiling, currency/category boundaries, RBAC, and tenant isolation.

## Boundaries
No grantor portal integration, legal amendment execution, disbursement, accounting posting, or guarantee of funder approval.