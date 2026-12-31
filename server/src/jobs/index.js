// Background jobs (SLA breach sweep, webhook retries) run here once a queue/provider is configured.
// Risk alerts are computed on demand in services/insights.js meanwhile.
export const JOBS=['sla-sweep','webhook-retry','notification-retry'];
