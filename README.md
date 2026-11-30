# GrantPilot

**Enterprise Grant Lifecycle & Funding Management Platform**

GrantPilot supports foundations, universities, NGOs, public funding teams, and corporate social-impact programs managing funding opportunities from application through review, award, disbursement, milestone reporting, and impact close-out.

## Product modules
- Tenant workspaces, program owners, reviewers, and applicant organizations
- Funding programs, eligibility rules, application forms, and submission windows
- Applicant profiles, draft/submitted applications, and document metadata
- Reviewer assignment, conflict declarations, scoring rubrics, and decisions
- Award budgets, allocation schedules, disbursement records, and amendments
- Milestone reporting, outcome indicators, audit trails, and portfolio dashboards

## Engineering direction
- React + TypeScript + Vite; Node.js + Express + TypeScript; MongoDB/Mongoose
- Tenant-scoped authorization and explicit applicant/reviewer permission boundaries
- Versioned forms and scoring rubrics; immutable decision and financial event history
- Decimal-safe money handling, validated workflow transitions, and indexed queries

## Milestone plan
1. Monorepo foundation, CI, configuration, API conventions
2. Identity, tenant organizations, applicant accounts, and RBAC
3. Funding programs, eligibility, and versioned application forms
4. Application submission, document references, reviewer assignment, and evaluation
5. Award decisions, budgets, disbursement tracking, and milestone reports
6. Impact analytics, audit exports, security review, and operational hardening

## Boundaries
The platform does not transfer money, guarantee eligibility, or make autonomous grant decisions. Payment execution and identity/eligibility verification require trusted external integrations and human oversight.
