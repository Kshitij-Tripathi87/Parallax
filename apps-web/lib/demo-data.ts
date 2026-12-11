export type ChangeSeverity = "Critical" | "High" | "Medium" | "Low";
export type ImpactConfidence = "Confirmed" | "Probable" | "Uncertain" | "Unsupported";

export const changes = [
  { id: "CHG-1042", title: "Response property removed", provider: "Stripe", operation: "GET /v1/customers/{id}", path: "components.schemas.Customer.properties.email", severity: "High" as ChangeSeverity, confidence: "Confirmed" as ImpactConfidence, refs: 3, tests: 2, detected: "12 min ago", state: "Needs review" },
  { id: "CHG-1041", title: "Enum value added", provider: "HubSpot", operation: "GET /crm/v3/objects/contacts", path: "Contact.lifecycleStage", severity: "Low" as ChangeSeverity, confidence: "Probable" as ImpactConfidence, refs: 2, tests: 1, detected: "48 min ago", state: "Investigate" },
  { id: "CHG-1038", title: "Endpoint deprecated", provider: "Billing API", operation: "POST /v1/invoices", path: "paths./v1/invoices.post", severity: "Medium" as ChangeSeverity, confidence: "Uncertain" as ImpactConfidence, refs: 1, tests: 0, detected: "Yesterday", state: "Unresolved" },
  { id: "CHG-1035", title: "Request field now required", provider: "Identity API", operation: "POST /v2/sessions", path: "SessionRequest.device_id", severity: "Critical" as ChangeSeverity, confidence: "Unsupported" as ImpactConfidence, refs: 0, tests: 0, detected: "Yesterday", state: "Source needed" },
];

export const integrations = [
  { name: "Stripe", category: "Payments", repo: "apps/billing-service", contract: "OpenAPI 3.1", version: "2026-12-08", status: "Monitoring", changes: 2, color: "stripe" },
  { name: "HubSpot", category: "CRM", repo: "apps/crm-sync", contract: "OpenAPI 3.0", version: "2026-12-09", status: "Monitoring", changes: 1, color: "hubspot" },
  { name: "GitHub", category: "Source control", repo: "apps/dev-portal", contract: "OpenAPI 3.1", version: "2026-12-07", status: "Monitoring", changes: 0, color: "github" },
  { name: "Slack", category: "Communication", repo: "apps/notifications", contract: "OpenAPI 3.0", version: "2026-12-06", status: "Source stale", changes: 0, color: "slack" },
  { name: "Identity API", category: "Authentication", repo: "packages/auth-client", contract: "OpenAPI 3.1", version: "2026-12-05", status: "Needs attention", changes: 1, color: "identity" },
  { name: "Billing API", category: "Finance", repo: "apps/finance", contract: "OpenAPI 3.0", version: "2026-12-04", status: "Monitoring", changes: 1, color: "billing" },
];

export const migrations = [
  { id: "PR #128", title: "Replace removed customer email field", provider: "Stripe", repo: "apps/billing-service", branch: "parallax/stripe-customer-email", state: "Draft PR", checks: "2 / 3 checks", outcome: "Incomplete", commit: "91b2c44", updated: "8 min ago" },
  { id: "PR #126", title: "Handle new lifecycle stage enum", provider: "HubSpot", repo: "apps/crm-sync", branch: "parallax/hubspot-lifecycle-stage", state: "Review requested", checks: "4 / 4 checks", outcome: "Passed", commit: "7c1a92e", updated: "Yesterday" },
  { id: "PR #121", title: "Prepare invoice endpoint migration", provider: "Billing API", repo: "apps/finance", branch: "parallax/invoice-endpoint", state: "Proposal", checks: "Not run", outcome: "Unverified", commit: "—", updated: "Dec 8" },
];

export const verificationRuns = [
  { id: "VR-2048", title: "Stripe customer response migration", repo: "apps/billing-service", commit: "91b2c44", status: "Incomplete", time: "8 min ago", checks: [{ name: "Unit tests", result: "Passed" }, { name: "Type check", result: "Passed" }, { name: "Integration tests", result: "Not run" }] },
  { id: "VR-2044", title: "HubSpot lifecycle stage migration", repo: "apps/crm-sync", commit: "7c1a92e", status: "Passed", time: "Yesterday", checks: [{ name: "Unit tests", result: "Passed" }, { name: "Type check", result: "Passed" }, { name: "Integration tests", result: "Passed" }] },
  { id: "VR-2039", title: "Billing endpoint analysis", repo: "apps/finance", commit: "—", status: "Not run", time: "Dec 8", checks: [{ name: "Unit tests", result: "Not run" }, { name: "Type check", result: "Not run" }, { name: "Integration tests", result: "Not run" }] },
];
