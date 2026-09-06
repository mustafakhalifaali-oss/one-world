# L5-M.5 — End-to-End Service Activation

Base: V11 + 285.

This patch does not modify the V11 UI. It adds an auditable end-to-end execution probe:

- `GET /api/providers/e2e?service=<id>&country=<cc>&location=<city>&lang=<lang>`
- Provider activation state is resolved before execution.
- Internal platform services are reported as `PLATFORM`.
- Unconfigured providers are reported honestly as `UNCONFIGURED`.
- Configured providers are actually invoked and failures are surfaced as `FAILED`, never converted into false `LIVE`.
- Results include provider, capability, result count, quality metadata when available, and error classification.

This is an execution/observability layer, not a claim that all 285 services have live external providers.
