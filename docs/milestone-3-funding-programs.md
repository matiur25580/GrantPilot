# Milestone 3 — Funding Programs, Opportunities & Eligibility Rules

## Outcome
Give sponsor organizations a tenant-isolated way to structure funding programs, publish funding opportunities, define explicit eligibility questions, and expose currently open calls to applicants. This milestone does not accept applications or make eligibility decisions.

## Domain model
- **GrantProgram** belongs to exactly one organization and has a tenant-unique code, description, focus areas and draft/active/archived lifecycle.
- **FundingOpportunity** belongs to one organization and one of that organization's programs. It defines a tenant-unique code, award range, currency, application window, public summary and explicit eligibility criteria.
- Eligibility criteria are versionable product inputs for a later application-form milestone; in this milestone they are descriptive questions only and are never automatically interpreted as an eligibility decision.

## Sponsor API
All organization endpoints require a verified sponsor access token and active server-resolved organization membership. The organization ID in the route is only a lookup key; it never grants access by itself.

- `GET /api/v1/organizations/:organizationId/programs` — paginated/searchable program list.
- `POST /api/v1/organizations/:organizationId/programs` — create a draft program.
- `PATCH /api/v1/organizations/:organizationId/programs/:programId` — update non-archived program details.
- `POST /api/v1/organizations/:organizationId/programs/:programId/archive` — archive a program.
- `GET /api/v1/organizations/:organizationId/programs/:programId/opportunities` — list tenant- and program-scoped opportunities.
- `POST /api/v1/organizations/:organizationId/programs/:programId/opportunities` — create a draft opportunity.
- `PATCH /api/v1/organizations/:organizationId/programs/:programId/opportunities/:opportunityId` — edit a draft only.
- `POST .../:opportunityId/publish`, `POST .../:opportunityId/close`, `POST .../:opportunityId/archive` — explicit lifecycle transitions.

Read access: owner, program administrator, grants officer, reviewer, auditor. Create/update/publish/close/archive access: owner, program administrator, grants officer. Applicant accounts are not sponsor members and use only the public catalogue.

## Public catalogue
- `GET /api/v1/opportunities` — paginated public catalogue of published opportunities whose opening time has arrived and closing time is still in the future.
- `GET /api/v1/opportunities/:opportunityId` — public details for an opportunity currently accepting applications.
- Draft, future-opening, closed, archived and unknown opportunities return no public detail.
- Public serializers expose only opportunity/program/organization catalogue fields and explicit eligibility prompts; no internal membership or user data.

## Validation and lifecycle
- Tenant-scoped unique codes are enforced by MongoDB compound indexes.
- Award minimum/maximum, three-letter currency, opening/closing timestamps, unique eligibility keys and select-option rules are validated.
- A program becomes active when its first opportunity is published.
- Only draft opportunities can be edited or published. Published opportunities can be closed; draft or closed opportunities can be archived.
- Published opportunities cannot be silently rewritten. A later milestone should introduce immutable form/criteria versions before application intake.
- Eligibility questions are not an automated eligibility engine and do not make funding decisions.

## Frontend
The sponsor workspace provides program creation/selection, opportunity draft creation, eligibility-question JSON entry, and publish/close/archive controls. Controls are role-aware and API authorization remains authoritative.

## Verification
CI validates TypeScript, MongoDB-backed integration tests and frontend/backend builds. Integration coverage includes cross-tenant concealment, reviewer read-only access, invalid award ranges, opportunity publishing, public visibility, post-publication immutability and closure.

## Out of scope
Applicant submissions, versioned application forms, reviewer assignments/scoring, conflict declarations, award approvals, disbursement, payment execution, automated eligibility decisions, email notifications and external funding integrations remain later milestones.
