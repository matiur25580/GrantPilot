# Milestone 4 — Applicant Application Intake

## Scope
This milestone adds the first application intake workflow to GrantPilot. Applicant accounts browse only currently open published opportunities, start a draft, save structured answers, resume drafts, and submit.

## Applicant API
All routes require a valid access token for an active applicant account. Sponsor users receive 403; every application query is scoped by the authenticated actor ID.

- `GET /api/v1/applications` — list the current applicant's applications.
- `POST /api/v1/applications` with `{ "opportunityId": "..." }` — start a draft for an open published opportunity. One application per applicant/opportunity is enforced by a unique index.
- `GET /api/v1/applications/:applicationId` — retrieve an owned application.
- `PATCH /api/v1/applications/:applicationId` with `{ "responses": { ... } }` — save draft answers only.
- `POST /api/v1/applications/:applicationId/submit` — validate required prompts and response types, then lock the application as submitted.

## Integrity and security
- Applicant identity comes from the verified token and active database user record, never a client-supplied applicant ID.
- Application records store the sponsor organization, opportunity, and a snapshot of the opportunity title, program, organization, and eligibility criteria at draft creation.
- Response keys must match the snapshotted question keys. Boolean, text, numeric, and single-select answers are validated on the server.
- Required answers are enforced at submission. The opportunity must still be published and inside its opening/closing window at submission time.
- Submitted applications cannot be edited through applicant endpoints. No sponsor review or decision API is introduced in this milestone.

## Frontend
Applicant workspaces include a public open-opportunity directory, application list, draft editor, save action, and submit action. Applicant accounts remain separate from sponsor organization membership.

## Boundaries
This is an intake workflow, not an eligibility engine. It does not score applicants, determine eligibility, assign reviewers, collect evidence uploads, approve awards, disburse funds, or send external notifications.
