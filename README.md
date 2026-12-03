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

## Security and product boundaries

- Tenant context is derived from authenticated active organization membership; never trust client-supplied tenant or role claims.
- GrantPilot does not determine eligibility autonomously, approve grants automatically, or transfer funds.
- Applicant intake and sponsor review are separate workflows. Review recommendations remain advisory.

## Milestone 2 — Identity and tenant access
Sponsor registration creates an organization owner workspace; applicant registration creates a separate applicant identity without sponsor membership. Passwords use bcrypt. Access JWTs validate issuer, audience and expiry. Opaque refresh tokens are stored as SHA-256 digests, rotated and revocable. Refresh credentials use HttpOnly cookies with Origin validation. Organization access is resolved from active database membership. Roles: owner, program administrator, grants officer, reviewer, finance officer and auditor. The final active owner cannot be removed.

See [Milestone 2 identity and tenancy](docs/milestone-2-identity-tenancy.md).

## Milestone 3 — Funding programs and opportunities
Tenant-scoped grant programs and funding opportunities support unique organization-level codes, award ranges, currencies, opening/closing windows and structured eligibility prompts. Draft/published/closed/archived transitions are validated. Only currently open published calls appear in the applicant catalogue. Eligibility prompts are descriptive inputs, not automated eligibility decisions.

See [Milestone 3 funding programs](docs/milestone-3-funding-programs.md).

## Milestone 4 — Applicant application intake
Applicant accounts browse open opportunities, create one application per applicant/opportunity, save draft answers, and submit with server-side required-answer/type validation. Opportunity/program/sponsor/question snapshots preserve what the applicant saw. Submitted applications are locked and scoped to the authenticated applicant.

See [Milestone 4 applicant intake](docs/milestone-4-applicant-intake.md).

## Milestone 5 — Application review and evaluation
Sponsor teams can list submitted applications, assign active organization reviewers, and collect structured 1–5 criterion scores with rationale, an overall comment and a non-binding recommendation. Reviewers see only their assignments. Assignment and submission events are retained; submitted reviews are locked. Scores do not change applicant status, determine eligibility, approve awards, or trigger payment.

See [Milestone 5 application review](docs/milestone-5-application-review.md).


## Milestone 6 — Funding decision register
Authorized sponsor decision-makers can record one immutable governance outcome after a completed reviewer evaluation: selected for award, declined, waitlisted, or request information. Award amounts are checked against the opportunity range and use its currency. A selection is not a contract or payment instruction.

See [Milestone 6 funding decision register](docs/milestone-6-funding-decisions.md).


## Milestone 7 — Award agreements

Selected funding decisions can be converted into versioned-in-practice agreement snapshots with award amount/currency, unique conditions and a sequenced milestone schedule. Grant operators issue agreements; the selected applicant account must explicitly accept before delivery reporting begins. Agreement events are retained. The workflow is not an e-signature or contract service.

## Milestone 8 — Grant reporting and disbursement controls

Recipients submit narrative progress, outcomes and expenditure summaries for each agreement milestone. Sponsors review reports with approve, revision-request or reject outcomes. Finance officers and owners can record disbursement authorizations only against approved reports, with milestone and total-award amount limits. Authorization is an internal governance record only: no file upload, payment processing, bank transfer or settlement is implemented.

See [Milestones 7–8 award agreements and grant oversight](docs/milestones-7-8-award-agreements-grant-oversight.md).

## Milestone 10 — Grant agreement change request governance

Applicants can submit auditable requests for timeline extensions, milestone budget reallocations, or scope changes to accepted grant agreements. Authorized sponsor staff independently review each request with reasoned decisions and an append-only event history. A review decision does not amend or execute the signed agreement, change the award amount, or authorize payment. Any binding amendment remains a separate contracting and signature process.

See [Milestone 10 grant agreement change requests](docs/milestone-10-grant-agreement-change-requests.md).

## Milestone 9 — Grant closeout and outcome verification

Sponsors can record a final outcome, lessons-learned and expenditure-reconciliation closeout for an accepted award after every agreement milestone has an approved report. Closeout records are tenant-scoped, immutable, uniquely constrained per agreement and attributed to the closing actor. Auditors can read the closeout register. Evidence is represented only by bounded opaque storage metadata; no files are uploaded. A closeout is an operational governance record and does not mark funds as paid or settled.

See [Milestone 9 grant closeout](docs/milestone-9-grant-closeout.md).

---

## Milestone 12 — Agreement amendment portfolio oversight

**Implemented on `main`** and documented in [`docs/milestone-12-portfolio-oversight.md`](docs/milestone-12-portfolio-oversight.md).

- **Portfolio endpoint:** `GET /api/v1/organizations/:organizationId/agreement-amendments/oversight`
- **Oversight:** Summarizes total, prepared, authorized and rejected amendment packages, plus prepared packages older than seven days. The stale count is bounded by the prepared count and is derived from the authenticated organization’s records.
- **Workspace:** The grant change-request workspace surfaces authorization backlog, completed decisions and aging prepared packages.
- **Governance boundary:** These are internal governance metrics only. They do not execute, sign, publish or apply amendments to accepted grant agreements and do not replace legal or accounting approval.

The overview is derived from persisted, tenant- or matter-scoped workflow records; it is an operational visibility feature, not an autonomous decision engine.

## Product brief and intended users
GrantPilot serves foundations, universities, NGOs, public funding teams, corporate social-impact programs, applicants, grant officers, reviewers, finance teams and auditors. It coordinates the funding lifecycle while keeping eligibility, award and payment decisions explicitly human-governed.

## Enterprise capability map
- Funding programs and opportunity publication with versioned/structured application context.
- Applicant intake, draft/submission validation and immutable submission snapshots.
- Reviewer assignment, criterion-based evaluation and non-binding recommendations.
- Funding decision register, award agreements and recipient milestone reporting.
- Finance authorization controls tied to approved reports and award limits.

## Architecture and quality
React/TypeScript/Vite, Express/TypeScript and MongoDB/Mongoose with validated configuration and tenant-aware APIs. Run `npm run typecheck`, `npm test` and `npm run build`. Review CI and API contracts before release. Keep financial amounts in integer minor units and never aggregate unlike currencies.

## Security and decision governance
Resolve sponsor tenant access from authenticated membership; applicant identity is separate from sponsor membership. Enforce reviewer assignment and separation of duties, retain decision rationale and audit history, and avoid treating scores as autonomous eligibility or award decisions. Disbursement records are internal authorizations only; they do not initiate bank transfers or payment settlement.

## Dashboard showcase — 12 illustrative screens

The following screens are **illustrative interface concepts** created with fictional applicants, program names and amounts. They are not screenshots from a live deployment, do not represent real grant records, and do not imply payment processing or automated award decisions. Each full-width panel is presented in a single-column sequence.

### 01 · Funding portfolio overview

![GrantPilot illustrative dashboard 01: Funding portfolio overview](docs/assets/dashboard/01-funding-portfolio-overview.svg)

Program pipeline, application volume and award commitments across sponsor programs.

### 02 · Program and opportunity catalog

![GrantPilot illustrative dashboard 02: Program and opportunity catalog](docs/assets/dashboard/02-program-and-opportunity-catalog.svg)

Open calls, award ranges, application windows and structured eligibility prompts.

### 03 · Applicant intake workspace

![GrantPilot illustrative dashboard 03: Applicant intake workspace](docs/assets/dashboard/03-applicant-intake-workspace.svg)

Applicant drafts, submissions and required response completion.

### 04 · Application completeness review

![GrantPilot illustrative dashboard 04: Application completeness review](docs/assets/dashboard/04-application-completeness-review.svg)

Structured answer validation, missing information and application readiness.

### 05 · Reviewer assignment board

![GrantPilot illustrative dashboard 05: Reviewer assignment board](docs/assets/dashboard/05-reviewer-assignment-board.svg)

Reviewer capacity, assignment coverage and separation of duties.

### 06 · Evaluation and scoring

![GrantPilot illustrative dashboard 06: Evaluation and scoring](docs/assets/dashboard/06-evaluation-and-scoring.svg)

Criterion-level scores, reviewer rationale and non-binding recommendations.

### 07 · Funding decision register

![GrantPilot illustrative dashboard 07: Funding decision register](docs/assets/dashboard/07-funding-decision-register.svg)

Human-governed selections, declines, waitlists and information requests.

### 08 · Award agreement workspace

![GrantPilot illustrative dashboard 08: Award agreement workspace](docs/assets/dashboard/08-award-agreement-workspace.svg)

Award conditions, acceptance state and milestone schedule.

### 09 · Milestone reporting

![GrantPilot illustrative dashboard 09: Milestone reporting](docs/assets/dashboard/09-milestone-reporting.svg)

Recipient progress, outcomes and expenditure summaries.

### 10 · Disbursement authorization

![GrantPilot illustrative dashboard 10: Disbursement authorization](docs/assets/dashboard/10-disbursement-authorization.svg)

Internal authorization controls tied to approved reports and award limits.

### 11 · Grant impact intelligence

![GrantPilot illustrative dashboard 11: Grant impact intelligence](docs/assets/dashboard/11-grant-impact-intelligence.svg)

Program outcome coverage and reporting completeness.

### 12 · M12 amendment authorization oversight

![GrantPilot illustrative dashboard 12: M12 amendment authorization oversight](docs/assets/dashboard/12-audit-and-governance.svg)

Prepared amendment-package aging, authorization decisions and portfolio backlog.

## Roadmap and production readiness
The milestone descriptions above define delivered workflows. Potential future work includes grant-management system integrations, secure evidence storage, configurable retention, reporting exports, notification delivery, accessibility validation, observability and independent financial/security review. None is implied as complete by this gallery. The product is not an e-signature, legal contract or payment-processing service.
