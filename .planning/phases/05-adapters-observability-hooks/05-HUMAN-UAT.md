---
status: partial
phase: 05-adapters-observability-hooks
source: [05-VERIFICATION.md]
started: 2026-06-03
updated: 2026-06-03
---

## Current Test

[awaiting human testing — requires a live `bun dev` / `bun start` server]

## Tests

### 1. End-to-end correlation-id flow (M1)
expected: Trigger any server action; the response header `x-request-id`, the structured `Logger` entries for that request, and `Exception.details.correlationId` (if an Exception is thrown) all share the SAME id.
result: [pending]

### 2. Dev upload route serves files (M3)
expected: After `getUploadService().put(...)`, `curl http://localhost:3000/api/dev/uploads/<key>` returns HTTP 200 with the file bytes and `Cache-Control: no-store`.
result: [pending]

### 3. Production guard on dev route (M4)
expected: With `NODE_ENV=production bun start`, `curl -i http://localhost:3000/api/dev/uploads/anything` returns HTTP 404 (route disabled outside dev).
result: [pending]

### 4. Inbound x-request-id reuse (M2)
expected: `curl -H "x-request-id: my-trace-id" http://localhost:3000/...` echoes `my-trace-id` unchanged in the response `x-request-id` header (sane inbound ids are reused, not regenerated).
result: [pending]

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps
