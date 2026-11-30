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
