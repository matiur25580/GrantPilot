# Milestone 11 — Agreement amendment authorization

This milestone adds a controlled second stage after an organization has approved a grant change request.

## Workflow

1. An applicant submits a change request against an accepted agreement.
2. An authorized grants manager reviews the request using the existing M10 workflow.
3. A different manager prepares a versioned amendment package from the current agreement baseline and the approved request.
4. An owner or finance officer independently authorizes or rejects the package with a reasoned note.
5. The amendment package remains a separately recorded authorization artifact. It does **not** silently mutate the accepted agreement or issue a replacement contract.

## API

- `GET /api/v1/organizations/:organizationId/agreement-amendments` — tenant-scoped, bounded list with optional status filter.
- `POST /api/v1/organizations/:organizationId/grant-change-requests/:requestId/amendment` — prepare a package from an approved request.
- `PATCH /api/v1/organizations/:organizationId/agreement-amendments/:amendmentId/review` — separate owner/finance authorization decision.

## Controls

- Organization identity is derived from authenticated membership middleware, not request body fields.
- The original request submitter and reviewer cannot prepare the package.
- The package preparer and original request reviewer cannot authorize it.
- Baseline and proposed terms are retained as snapshots; one package per change request is enforced by a unique tenant-scoped index.
- Authorization is a governance record, not legal advice, accounting approval, or an automated contract amendment. Applying terms to an executed agreement remains an explicit separately controlled process.
