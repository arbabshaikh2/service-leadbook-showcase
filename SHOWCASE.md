# Leadbook: from first enquiry to booked work

**Problem:** Home-service businesses can lose track of enquiries when form requests, phone calls and estimates are organized separately. Leadbook illustrates a single journey from a customer-facing request form to an owner-facing CRM workspace.

**Proposed service:** A tailored lead-to-booking implementation using a branded website and GoHighLevel, with verified lead capture, an opportunity pipeline, appointment scheduling and suitable follow-up. The five projects provide a working browser-local representation of that journey; real GHL configuration is separate.

## Try it

1. Open a niche site. Choose a service and enter fictional name/email, preferred date and available window.
2. Try an invalid email, an empty required field or a previously reserved window. The form refuses invalid input and shows the relevant reason.
3. Save a valid request. Open the owner workspace: the request is in New alongside a lead captured event and a simulated follow-up entry.
4. Change the stage to Estimate scheduled. The event log records the change and a simulated reminder. Reload to verify persistence.
5. Export CSV (formulas are escaped); use Clear local records to reset that niche. No message is sent.

## Technical implementation

- Zero-dependency HTML/CSS/native ES modules.
- Configurable niche data and shared state/validation engine. Independent local-storage key for each business.
- Original vector artwork, responsive layouts, meaningful labels, accessible feedback and keyboard controls.
- Input validation, local scheduling conflict checks, deterministic follow-up events, history, CSV escape protection.
- Node's built-in test runner; see test.mjs. The local flow is separately exercised through a browser.

## What can be adapted

Each fictional independent project can be restyled with a real client's branding, forms, business fields and schedule. Real production delivery requires authorized GHL account access, calendars, sending permissions, real data storage, authentication, server-side idempotency, delivery monitoring and end-to-end integration tests. No real contacts, appointments, commercial results or external messages are asserted here.
