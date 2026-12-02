# Milestone 6 — Funding Decision Register

## Scope
Authorized sponsor decision-makers can record one human governance outcome for an application after a reviewer evaluation has been submitted. Outcomes are selected for award, declined, waitlisted, or request information. Selecting an application for award requires an amount within the opportunity's published range; the opportunity currency is copied into the decision record.

## API
All endpoints require sponsor authentication, active tenant membership, and owner, program administrator, or grants officer role.

- `GET /api/v1/organizations/:organizationId/decision-queue` — submitted applications with completed evaluations and any recorded decision.
- `GET /api/v1/organizations/:organizationId/decisions` — recent immutable decision records.
- `POST /api/v1/organizations/:organizationId/decisions` — record a decision using `applicationId`, `outcome`, `rationale`, optional `committeeReference`, and `awardAmount` only for `selected_for_award`.

## Integrity and authorization
- Tenant scope comes from authenticated active membership, never a client-supplied organization claim.
- Only owner, program administrator, and grants officer can read the decision queue or record decisions.
- A submitted application and completed review in the same organization are prerequisites.
- Award amount is validated against the source opportunity's minimum and maximum; currency is sourced from that opportunity.
- One decision per application and organization is enforced by a unique index. Decision records are immutable through this API.
- The decision captures the deciding user, timestamp, completed review reference, opportunity snapshot and optional committee reference.

## Boundaries
A recorded selection is a governance decision, not a grant agreement, legal contract, payment instruction, funds transfer, eligibility automation, or proof of disbursement. Applicant notification, appeals, award contracting, finance controls, and payment integrations remain future work.
