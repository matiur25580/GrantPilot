# M13 — Grant Change Control & Budget Reforecast Governance

## Outcome
Govern post-award changes to scope, milestones and budget allocations with traceable review and versioned internal reforecasting. Existing M10 applicant change requests and M11 amendment authorization remain the request/legal-document workflow; M13 adds a separate cost-category budget control layer.

## Budget baseline
- Finance owner/finance officer records one organization-scoped baseline for an accepted grant agreement.
- The baseline captures the fixed award ceiling, agreement currency and declared allocation by eligible cost category: personnel, equipment, travel, supplies, contractual services, training and other.
- Baseline allocations must be unique by category, non-negative and within the fixed award ceiling. The baseline is immutable; current allocations are separately maintained with a monotonically increasing approved version.

## Reforecast workflow
- A proposal requires an approved M10 change request for the same accepted agreement, the current expected budget version, effective date, impact narrative and optional private evidence metadata.
- Reforecast versions preserve a complete baseline snapshot and proposed allocations; category-level before/after/delta values are deterministic.
- Program review is performed by an owner/program administrator/grants officer. Finance authorization is performed by an owner/finance officer and must be a different person from both preparer and program reviewer.
- Only finance authorization advances the active allocation snapshot and budget-plan version. Stale versions and concurrent pending proposals are rejected.
- Decisions require rationale. Rejected and revision-requested proposals remain historical records; a new proposal receives a new sequence number.

## API
All routes are under `/api/v1/organizations/:organizationId`:
- POST `/agreements/:agreementId/budget-baseline`
- GET `/budget-plans?page=&limit=`
- POST `/agreements/:agreementId/budget-reforecasts`
- GET `/budget-reforecasts?agreementId=&status=&page=&limit=`
- GET `/budget-reforecasts/:reforecastId`
- PATCH `/budget-reforecasts/:reforecastId/program-review`
- PATCH `/budget-reforecasts/:reforecastId/finance-review`

## Security and integrity
- Every read/write uses authenticated organization membership middleware; tenant scope comes from `res.locals.organizationId`, never request-body identifiers.
- Agreement, change request and budget plan must all belong to that tenant; change request must already be approved.
- Category allowlist, unique category keys, non-negative finite amounts and award-ceiling checks are enforced server-side.
- Evidence accepts opaque `vault://`, `s3://`, or `gs://` references only; no binary upload/download is implemented.
- Budget plan baseline is immutable and reforecast records are historical snapshots. Expected-version compare-and-set prevents stale plan advancement.
- Cross-document plan and reforecast updates currently use separate MongoDB writes. Replica-set transaction/outbox hardening is a remaining reliability requirement; monitor for the explicit reconciliation error if a process failure occurs between them.

## Boundaries
This is an internal grant budget governance record, not a signed legal amendment, grantor approval, payment, disbursement, accounting posting, or guarantee of funder acceptance. The award ceiling and currency are immutable from the accepted agreement; this milestone does not increase the award amount or aggregate across currencies.
