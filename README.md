# Leadbook — Home-service lead-to-booking projects

Five independently built, responsive service-business websites, each with customer intake, availability checks and a local owner workspace. The fictional brands illustrate how a real business could organize inbound requests through a lead-to-booking system.

## Run

Use Node.js 20+ for tests and regeneration, and a static server to open the project:

```sh
npm test
npm run generate
python3 -m http.server 8000
```

Open http://localhost:8000. No package install, login, API key or billing is required.

## Projects

| Industry | Customer journey | Owner workflow |
|---|---|---|
| Roofing | Ridge & Line — inspection or repair intake | Quote and inspection pipeline |
| HVAC | Airward — heating/cooling service request | Service window and follow-up |
| Plumbing | Valve & Co. — leak, drain or fixture request | Appointment intake and prioritization |
| Remodeling | Forma Home — kitchen/bath consultation | Qualification, appointment and proposal |
| Landscaping | Verdant Grounds — garden/site visit | Site request and estimate tracking |

The owner workspace lets users update opportunity stages, review event logs, download CSV, and clear their local records. Requests are saved in localStorage, separately per business. Availability is simulated within the current browser; there is no shared calendar or real booking system. Confirmations/reminders are workflow event entries only, not transmitted messages.

## Production integration path

A production implementation can replace local storage with a server-side authenticated API, create a contact and opportunity through an authorized GoHighLevel integration, use an actual calendar availability endpoint, apply consent/notification preferences and let an approved workflow send updates. Keep access tokens server-side; use idempotency keys, server-side validation, audit logs, role-based permissions, retry/backoff, and calendar race handling. See SHOWCASE.md for the full flow and scope.

## License & attribution

MIT. Independent portfolio project by Arbab Shaikh. Fictional brands and original vector illustrations, not commissioned client work. Do not enter real customer information into this public preview. No real GHL, email, SMS or calendar integration is claimed.
