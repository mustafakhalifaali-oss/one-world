# One World Matrix — L5-M.15 Provider Activation Impact

Purpose: rank providers by *activation impact* so engineering effort can target providers that unlock the most high-priority services.

This is not financial ROI. The score is a weighted service-dependency impact score and does not assume provider cost, revenue, or commercial value.

Route: `GET /api/providers/activation/impact`

The route reports provider, credential state, dependent service count, priority counts, readiness, and a recommended next action without exposing secret values.

This patch does not modify V11 HTML/CSS.
