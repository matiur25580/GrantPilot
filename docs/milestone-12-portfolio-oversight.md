# M12 — Agreement amendment portfolio oversight

## Purpose
Give grant administrators and finance reviewers a tenant-scoped view of prepared amendment packages and independent authorization workload.

## API
- `GET /api/v1/organizations/:organizationId/agreement-amendments/oversight`
- Requires the existing organization role and amendment-read permissions.
- Reports total, prepared, authorized and rejected packages, plus prepared packages older than seven days.
- The stale count is bounded by the prepared count; all values are derived from the organization's amendment records.

## Workspace
The grant change-request workspace displays authorization backlog, completed decisions and aging prepared packages.

## Boundaries
Metrics describe internal amendment governance records only. They do not execute, sign, publish or apply amendments to accepted grant agreements and are not accounting or legal approval.
