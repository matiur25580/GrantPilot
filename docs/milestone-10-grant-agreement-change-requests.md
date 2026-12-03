# Milestone 10 — Grant agreement change request governance

## Purpose
Provide an auditable process for applicants to request changes to an accepted grant agreement and for authorized sponsor staff to independently review those requests.

## Supported requests
- Timeline extension with a revised schedule for every existing milestone.
- Milestone budget reallocation that preserves the original planned total and never exceeds the accepted award amount.
- Scope-change proposals recorded with a rationale and proposed change narrative.

## Controls
- Applicant access is limited to accepted agreements owned by that applicant.
- Organization context and agreement ownership are resolved server-side; clients cannot submit organization, applicant or award values.
- One submitted request may be pending per agreement; request history remains tenant-scoped and applicant-scoped.
- Milestone keys cannot be added, removed or duplicated in a revised schedule.
- Sponsor reviewers require an authorized organization role; request creators cannot review their own submissions.
- Decisions are conditional state transitions with actor-attributed, append-only lifecycle events and a reasoned review note.
- Register queries are bounded and support status filters and pagination.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/applicant/grant-change-requests` | Applicant's own request history |
| POST | `/api/v1/applicant/award-agreements/:agreementId/change-requests` | Submit a change request for an accepted agreement |
| GET | `/api/v1/organizations/:organizationId/grant-change-requests` | Tenant-scoped sponsor register |
| PATCH | `/api/v1/organizations/:organizationId/grant-change-requests/:requestId/review` | Independent sponsor decision |

## Legal and operational boundary
Approval, rejection or revision request is an internal governance record only. It does not modify the accepted agreement, change the award amount, authorize a payment, notify counterparties, or constitute a legally executed amendment. Any binding amendment must follow the organization's separate authorized contracting and signature process. This workflow does not provide legal advice.
