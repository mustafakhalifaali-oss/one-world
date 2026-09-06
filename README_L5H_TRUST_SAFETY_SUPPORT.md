# L5-H — Trust, Safety & Support

Built on the official V11 + 285 baseline and L5-G.

## Scope
- Security Center
- Privacy & Protection
- Accessibility
- Terms & Conditions
- Emergency & Safety guidance
- Contact Us submission
- Authenticated Complaints
- Authenticated Reports
- Authenticated Disputes
- Authenticated support request history

## UI contract
No V11 visual redesign. No CSS changes. `platform-v11.js` only receives functional handlers so the existing footer actions open real support workflows.

## Trust contract
The system does not claim emergency dispatch, financial execution, fraud resolution, or legal adjudication. These are information/reporting workflows until real external providers and operational teams are connected.

## Runtime
`/api/support/docs/:key` and `/api/support/emergency` are public. Contact is public. Complaints, reports, disputes, and request history require an authenticated session.
