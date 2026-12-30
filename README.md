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

## Airward callback recovery desk (v1.1)
Open [recovery.html](recovery.html) or follow the HVAC project link. This separate workflow harness models an unanswered callback and the exact-inquiry staff handoff, rather than sending actual reminders. Choose only a fictional household; grant or withhold sample permission; capture a request; record a missed callback; assign a staff owner and mark handled (or simulate a customer reply); advance 15 minutes and run the worker. The action is skipped with an explicit reason and owner. Duplicate intake event replay creates no extra record. A distinct enquiry from one contact is independent, while contact-level opt-out cancels all pending actions and blocks new ones. Urgent requests go to human dispatch. Pause/resume, audit export, and browser-local persistence are included.

This uses deterministic state transitions in `recovery-engine.mjs` and a static UI. It is **not** connected to the booking form, GHL, n8n, telephony, or real delivery. Consent here is a synthetic boolean, not a compliance determination. The worker is manually advanced rather than a real scheduler; production needs per-provider event IDs, authenticated staff, contact-level consent verification, durable transaction boundaries, row locking and delivery acknowledgments. Do not submit real data. Tests: `npm test`.

Design evidence: a public HVAC workflow brief requested missed-lead follow-up automation, and HighLevel's [missed-call text-back guide](https://help.gohighlevel.com/support/solutions/articles/48001239140) and [Stop on Response workflow setting](https://help.gohighlevel.com/support/solutions/articles/155000006910-workflow-setting-stop-on-response-call-action-disable-voicemail-detect) show why scope and handoff need explicit treatment. The project is independent, not built for that requester or proof of a platform bug.

Optional reproducible real-browser regression: install Python Playwright and Chromium into your own development environment, then run `python recovery-browser-test.py` (or set `CHROMIUM_EXECUTABLE` to a compatible Chromium path). The script starts a loopback static server and checks desktop and mobile workflows, duplicate intake, staff handoff, consent reset, persistence, audit export and reset. Pass the deployed base URL as the sole argument to repeat the same guest smoke test. No network contacts or real messages are used.

## Keyboard workflow reliability (v1.2)
The owner board replaces cards when their stage changes. A keyboard user previously lost focus to the document body after moving a request. The updated UI restores focus to the same request's stage selector using its record ID, scrolls the control into view, announces the stage outcome through a compact status region, and retains focus if a reservation conflict prevents a move. A visible focus ring helps identify the focused control. The request details modal disables interaction with the background and returns focus to its invoking control on Escape or Close. This applies to the shared board for all five industry previews.

See [ACCESSIBILITY-QA.md](ACCESSIBILITY-QA.md) for a scoped keyboard testing record and reproduction steps. Run `CHROMIUM_EXECUTABLE=/path/to/chromium python keyboard-browser-test.py` (requires Python Playwright and a compatible Chromium). An optional base URL runs the same regression in separate fresh browser contexts against deployment. This is a targeted keyboard improvement, not a full WCAG compliance claim or a screen-reader audit.
