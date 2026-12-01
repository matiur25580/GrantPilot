# GrantPilot

Enterprise grant lifecycle and funding management platform for foundations, universities, NGOs, public funding teams, and corporate social-impact programs.

## Milestone 1 foundation

- React + TypeScript + Vite web application
- Node.js + Express + TypeScript API
- MongoDB/Mongoose connection
- Zod environment validation
- Helmet, explicit CORS origin, JSON body limit, centralized 404/error responses
- Versioned API metadata and health endpoint
- API foundation tests, Docker Compose, and GitHub Actions CI

## Requirements
Node.js 22+, npm 10+, Docker (optional, for MongoDB).

## Local setup
```bash
cp .env.example .env
npm install
docker compose up -d mongodb
npm run dev
```

Web: http://localhost:5173  
API: http://localhost:4000/api/v1  
Health: http://localhost:4000/api/v1/health

## Validation
```bash
npm run typecheck
npm test
npm run build
```

## Scope and security boundaries

Milestone 1 does not implement authentication, tenant authorization, applicant accounts, grant applications, reviewer decisions, award accounting, or payment execution. Those belong to later milestones. The health endpoint reports database connectivity but does not expose credentials or database details. Never trust a client-supplied tenant identifier; tenant context must be derived from authenticated membership when Milestone 2 is implemented.

GrantPilot does not determine eligibility autonomously, make grant decisions, or transfer funds.

## Milestone 2 — Identity and tenant access

- Sponsor registration creates an organization owner workspace; applicant registration creates a separate applicant identity without sponsor membership.
- Passwords use bcrypt hashing. Access JWTs validate issuer, audience and expiry. Refresh tokens are opaque, stored as SHA-256 digests, rotated atomically, and revocable by session or account.
- Refresh credentials are delivered in HttpOnly cookies; cookie endpoints validate the configured client Origin. Production requires a non-default `JWT_ACCESS_SECRET` and uses Secure cookies.
- Organization access is resolved from the authenticated user and active database membership. Client-supplied organization IDs and role claims are never treated as authorization proof.
- Organization roles: owner, program administrator, grants officer, reviewer, finance officer and auditor. Applicant accounts are not sponsor tenant members.
- The final active owner cannot be removed. Program administrators cannot assign finance permissions; only owners can manage memberships.
- Local development: configure `JWT_ACCESS_SECRET`, `JWT_ISSUER` and `JWT_AUDIENCE` in `.env`, then run the setup commands above.

CI runs MongoDB-backed identity integration tests in addition to typecheck, unit tests and builds. This milestone does not implement email invitations, SSO, MFA, program/application workflows, autonomous eligibility decisions, grant awards or payment execution.

## Milestone 3 — Funding programs and opportunities

- Sponsor organizations can create tenant-scoped grant programs and funding opportunities with unique organization-level codes.
- Opportunities include award ranges, currency, opening/closing windows, and explicit structured eligibility questions.
- Draft/published/closed/archived transitions are validated; published opportunities cannot be edited in place.
- Only currently open, published calls appear in the public applicant opportunity catalogue.
- Organization access is resolved from authenticated membership. Owners, program administrators and grants officers can manage funding records; reviewers and auditors are read-only.
- Eligibility questions are descriptive inputs only. GrantPilot does not infer eligibility, score applicants, approve awards or execute payments.

See [Milestone 3 API and lifecycle documentation](docs/milestone-3-funding-programs.md). Applicant submissions and versioned application forms are a later milestone.


## Milestone 4 — Applicant application intake

- Applicant accounts can browse currently open published opportunities and create one application per applicant/opportunity.
- Starting an application snapshots the published opportunity's eligibility prompts and sponsor/program labels so later catalogue changes do not rewrite the applicant's form.
- Applicants can save draft responses, resume their own drafts, and submit only while the opportunity is accepting applications.
- Server-side validation checks required prompts and response types/options. Submitted applications are locked against applicant edits.
- Every application read/write is scoped to the authenticated applicant identity; sponsor membership IDs and client-supplied applicant IDs are not accepted.
- Submission is an intake event only. It does not make an eligibility decision, assign reviewers, score applications, approve awards, or execute payments.

See [Milestone 4 applicant intake documentation](docs/milestone-4-applicant-intake.md).
