# Milestone 5 — Application Review & Evaluation

## Scope
Sponsor teams can inspect submitted applications, assign one active organization reviewer, and receive a structured, explainable evaluation. Reviewers can submit one locked review with a 1–5 score and rationale for every snapshotted eligibility criterion, an overall comment, and a non-binding recommendation.

## API
All routes require sponsor authentication and an active organization membership. The organization ID is resolved by middleware; client-provided tenant identifiers are not trusted.

- `GET /api/v1/organizations/:organizationId/applications` — paginated submitted applications (response bodies are not included in the list).
- `GET /api/v1/organizations/:organizationId/reviewers` — active reviewer identities; managers only.
- `POST /api/v1/organizations/:organizationId/applications/:applicationId/assign` — assign an active reviewer in this organization.
- `GET /api/v1/organizations/:organizationId/reviews` — manager review list; reviewers see only their assignments.
- `POST /api/v1/organizations/:organizationId/reviews/:reviewId/submit` — submit a complete criterion-by-criterion evaluation.

## Controls
- Only owner, program administrator, and grants officer can assign/reassign reviewers.
- Reviewer access is restricted to assignments belonging to their authenticated user ID.
- Review records are tenant-scoped and unique per application.
- Submitted reviews are locked; reassigning a submitted review is rejected.
- Every assignment/reassignment/submission adds an event to the review's event history.
- Scores require a 1–5 integer and a rationale. All snapshotted criteria must be scored exactly once.
- Recommendations are advisory and do not change applicant/application status or award/payment state.

## Boundaries
This milestone does not make eligibility determinations, automatically rank applicants, approve or decline grants, allocate budgets, create awards, transfer funds, upload evidence, or notify external systems. Scores are reviewer-authored decision support, not an automated decision engine.
