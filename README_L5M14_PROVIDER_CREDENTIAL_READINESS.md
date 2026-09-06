# One World Matrix — L5-M.14 Provider Credential Readiness

Purpose: create a truthful provider credential/dependency matrix without exposing secret values.

Route: GET /api/providers/credentials

Fields include provider, scope, credentialEnv, requiresCredential, configured, readiness, dependentServices and dependentServiceIds.

This patch does not change V11 UI/CSS and does not require API keys to be supplied in the repository or chat.
