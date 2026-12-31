# API (base /api/v1, cookie auth except public)
Public: GET /health · GET /public/stats · GET /tracking/:id · GET /tracking/:id/receipt · POST /pricing/quote
Auth: POST /auth/register|customer,merchant · POST /auth/login · POST /auth/logout · GET /auth/me · POST /auth/forgot-password · POST /auth/reset-password
Dashboard: GET /dashboard?branchId&status · GET /analytics/insights · GET /analytics/risk-alerts · GET /reports/shipments.csv · GET /reports/summary
Shipments: GET /shipments?q&status&branchId&page&limit · GET /shipments/:id · POST /shipments · PATCH /shipments/:id
  POST /shipments/:id/status|cancel|assign-rider|reschedule|return|rate · GET /shipments/:id/label
Operations: GET /dispatch/queue · POST /dispatch/route-plan · GET/POST /riders · PATCH /riders/:id
  GET/POST /branches · GET /hubs · GET /warehouses · POST /scanning/scan · POST /transfers
POD/Finance: POST /pod · GET /finance/overview · POST /finance/cod/:id/reconcile · POST /finance/settlements
  POST /finance/invoices/:id/pay · POST /finance/refunds
Portals: GET /portal/me · POST /addresses · POST /pickups · GET /bulk/template.csv · POST /bulk/import
Care: GET/POST /tickets · POST /tickets/:id/reply · GET /exceptions · POST /exceptions/:id/resolve
  GET /notifications · POST /notifications/read-all
Admin: GET/POST /users · PATCH /users/:id · GET /roles · GET /customers · GET /merchants
  GET/PATCH /settings · GET /integrations · POST /integrations/api-keys · POST /integrations/webhooks
  GET /audit-logs · GET /search?q
Errors: {error} with 400/401/403/404/409/422/429. Pagination: page/limit, {items,total,page,limit}.
