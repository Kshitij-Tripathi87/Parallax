# PARALLAX contract catalogue

- `parallax-api.v1.openapi.yaml`: canonical API contract for all console/backend resources.
- `ai/*.schema.json`: strict task-specific AI output contracts. Every response is still checked against evidence IDs and business invariants after JSON Schema validation.
- `events/domain-event.v1.schema.json`: versioned outbox/domain event envelope.

The AI schemas use JSON Schema Draft 2020-12 for repository validation. Before using any schema with a model API's strict structured output mode, pass it through an adapter that checks that schema features are supported by the selected model/API. Do not assume every JSON Schema keyword is accepted by every provider.
