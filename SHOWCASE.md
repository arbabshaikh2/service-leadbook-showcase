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

## New operational workflow: Airward callback recovery
**Problem:** A reminder scheduled after a missed callback may become stale when a staff member already handles that exact enquiry. Avoid duplicate follow-ups without suppressing unrelated new enquiries.

**Walkthrough:** [Open the callback recovery desk](recovery.html). Grant synthetic permission, capture a sample enquiry, replay the original event, record a missed callback, select Morgan and mark handled. Advance 15 minutes and run the worker. The job is Skipped, with Morgan listed in its reason and audit. Try a new enquiry from the same household, a no-consent enquiry, an urgent escalation, and a contact opt-out. Export the JSON audit. The system records simulated actions only.

**Showcase caption:** Built an independent HVAC callback recovery workflow that rechecks consent and staff ownership at execution time, deduplicates events, prevents stale reminders after handoff and provides an auditable local trace. A provider-neutral workflow prototype using sample records; no production CRM, sending or commissioned client work.

## Keyboard-accessible lead operations
A real keyboard navigation defect was reproduced in the published independent pipeline: moving a request from New to Qualified left focus on the page body. v1.2 preserves focus on the moved request, scrolls the stage selector into view, reports stage changes/conflicts, and keeps the details dialog's background inert until closed.

**Walkthrough:** Open the roofing project, try an invalid sample request, then submit fictional details, a sample time window and the preview acknowledgement. Open the owner workspace, use Arrow Down on a stage selector, then Tab to View request & log. Press Enter and Escape to verify focus return.

**Showcase caption:** Improved keyboard reliability in an independent lead-to-booking workflow: reproduced a focus loss, fixed it using stable record IDs, added accessible status feedback and modal focus return, and tested at desktop/mobile viewport widths. See the scoped accessibility record. No full WCAG, native CRM or commissioned-client claim.
