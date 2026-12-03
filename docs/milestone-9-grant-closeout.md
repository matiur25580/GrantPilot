# Milestone 9 — Grant Closeout & Outcome Verification

## Scope
Grant closeout records the final outcomes, lessons learned, expenditure reconciliation narrative and evidence metadata for an accepted award agreement.

## Governance rules
- Closeout is organization-tenant scoped; organization identity comes from authenticated active membership, never the request body.
- Only owners, program administrators and grants officers can create a closeout. Auditors can read the register.
- Every agreement milestone must have a corresponding approved grant report before closeout.
- One immutable closeout record is allowed per agreement (unique organization/agreement index).
- The record snapshots award amount/currency and references the approved milestone reports.
- Closeout events capture the actor, timestamp and reason. Evidence references are opaque storage references; this feature does not upload files.
- No grant is marked as paid or financially settled. Closeout is an operational governance record, not a payment or accounting integration.

## API
- GET /api/v1/organizations/:organizationId/grant-closeouts
- POST /api/v1/organizations/:organizationId/grant-closeouts

## Validation
Run `npm run typecheck`, `npm test`, `npm run build` and lint. Integration coverage should verify incomplete milestone rejection, successful closeout, duplicate conflict and cross-tenant denial.
