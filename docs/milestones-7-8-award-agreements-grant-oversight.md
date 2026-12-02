# GrantPilot Milestones 7–8 — Award agreements and grant delivery governance

## Milestone 7: Award agreement lifecycle
- A selected-for-award decision can be converted into one organization-scoped agreement draft.
- Agreement records snapshot the decision's opportunity title/code, award amount and currency; the source decision remains immutable.
- Sponsor grant operators define unique conditions and a sequenced milestone schedule with due dates and planned amounts. Planned amounts cannot exceed the selected award amount.
- Draft agreements are explicitly issued by an authorized grant operator and accepted by the applicant identity that owns the selected application.
- Issue and acceptance events are retained; only the intended applicant can accept an issued agreement.
- Agreement issuance and acceptance are governance records only, not contracts signed by a qualified electronic-signature provider.

## Milestone 8: Progress reporting and disbursement authorization
- Accepted recipients submit one report per agreement milestone, with narrative, outcomes, expenditure summary and optional evidence-reference metadata.
- Evidence is metadata-only: opaque reference, file name, content type, bounded size and optional SHA-256. This API does not accept file bytes, public URLs or implement storage/upload.
- Sponsor grant and finance roles can approve, request revision or reject a submitted report. A revision-requested report can be resubmitted; approved/rejected reports are locked.
- Finance officers and owners can create an immutable disbursement authorization only against an approved report and accepted agreement.
- Authorization amount is bounded by the milestone plan and the agreement award total; unique agreement/milestone keys prevent duplicate authorization.
- Authorization records retain amount, currency, reference, authorizer and timestamp. They do not initiate bank transfers, payments, settlement, refunds or accounting entries.

## API surface
- POST/GET /api/v1/organizations/:organizationId/award-agreements
- POST /api/v1/organizations/:organizationId/award-agreements/:agreementId/issue
- GET /api/v1/applicant/award-agreements
- POST /api/v1/applicant/award-agreements/:agreementId/accept
- POST /api/v1/applicant/award-agreements/:agreementId/milestones/:milestoneKey/reports
- GET /api/v1/applicant/grant-reports
- GET /api/v1/organizations/:organizationId/grant-reports
- PATCH /api/v1/organizations/:organizationId/grant-reports/:reportId/review
- GET/POST /api/v1/organizations/:organizationId/disbursement-authorizations

## Authorization
- Grant operators (owner, program administrator, grants officer) draft and issue agreements.
- The applicant account associated with the selected decision accepts its issued agreement and submits milestone reports.
- Grant operators and finance officers review reports; owner or finance officer authorizes disbursements. Auditors have read access to the registers.
- Organization context always comes from the authenticated active membership, never from a client-supplied organization claim. Applicant ownership is checked against the stored applicant ID.

## Limitations and production follow-up
- No contract generation, e-signature, legal review, budget accounting, invoice processing, payment provider, bank transfer, settlement confirmation or funds movement is implemented.
- Evidence references are opaque metadata only; a separately secured upload/storage integration and access-control review are required.
- Multi-user concurrent authorization limits should use a transaction or atomic budget reservation before handling material funds. This milestone records internal authorization intent only.
- Date reminders, recurring reports, amendment workflows, grant close-out and recovery/clawback workflows are deferred.
- Use synthetic records until privacy, retention, financial-control and legal reviews are complete. This is not a claim of production readiness or regulatory certification.

## Integration validation

The MongoDB-backed integration suite exercises the award governance path end to end: selected funding decision → issued agreement → authenticated applicant acceptance → milestone report submission → sponsor approval → amount-bounded disbursement authorization. It also verifies over-limit rejection, duplicate authorization prevention, persisted report/authorization state, and that a different applicant cannot accept another recipient's agreement. These are internal governance records only; no external payment or settlement is performed.


## Automated integration validation
The MongoDB-backed API integration suite exercises the complete governance path with synthetic records:
- A selected-for-award decision is snapshotted into an organization-scoped agreement with milestone and condition constraints.
- A grant operator issues the agreement; only the linked applicant account can view and accept it.
- The recipient submits a milestone report with bounded opaque evidence-reference metadata.
- An authorized sponsor reviewer records an approval with a reasoned note.
- Finance authorization rejects an amount above the milestone ceiling, persists a valid authorization with the agreement currency, and rejects a duplicate agreement/milestone authorization.
- A different applicant cannot accept another recipient's agreement.

These tests validate workflow persistence and tenant/identity boundaries. They do not validate actual contract execution, evidence-file access, accounting reconciliation, bank settlement, or payment movement.
