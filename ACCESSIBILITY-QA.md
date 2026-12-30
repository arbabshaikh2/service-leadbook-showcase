# Leadbook keyboard QA record — December 30, 2026

## Business relevance
Agencies publicly emphasize accessibility alongside front-end delivery; for example [See Girl Work's agency site](https://seegirlwork.com/website-design-agency-in-toronto/) describes accessible websites, and its [public hiring listing](https://www.simplyhired.ca/search?q=remote+freelance&l=canada) calls for keyboard and screen-reader checks and a written test record. No relationship to this agency or work on its systems is claimed. This is an independent improvement to a fictional home-service lead workflow. 

## Baseline finding
- Public release a1d6825, Ridge & Line roofing intake and owner workspace.
- Synthetic sample request; invalid submission placed focus on the Name input and supplied an associated validation message.
- In the published browser, pressing Arrow Down on the sample request's stage selector moved it from New to Qualified, but `document.activeElement.tagName` became `BODY` (no control label). The board rebuilt its focused element without restoration.
- The sample was moved to Lost afterward to release the local time window. No real messages, booking, or CRM actions occurred.

## Changes
- Stable request-ID focus restoration after successful moves and blocked reservation changes; scroll into view and visible focus ring.
- A dedicated polite, atomic stage status rather than announcing the entire rebuilt board.
- Inert background while the request details dialog is open; Escape/Close returns to the triggering button.
- Original booking logic, stage IDs, synthetic data model, and recovery workflow retained.

## Reproduction and verification
Tools: Chromium 158.0.8127.0 headless with Python Playwright, fresh storage contexts at 1440 × 1000 and 390 × 844 CSS pixels; local static HTTP server. Baseline also reproduced through the publicly deployed Chrome browser.

| Check | Expected result |
|---|---|
| Invalid request | First invalid name receives focus, with associated error and aria-invalid |
| Keyboard stage change | Arrow Down changes New to Qualified; same record's selector remains focused, is visibly outlined and lies inside scroll region |
| Follow-on Tab | Reaches View request & log for the moved record |
| Request details | Enter opens details, Tab and Shift+Tab remain inside; Escape restores focus and background interaction |
| Reservation conflict | Reopen a Lost request whose slot is held by a second sample; preserve original stage and selector focus; report conflict |
| Persistence | Reload retains accepted stage without changing the other record |
| Layout | No page-level horizontal overflow in either viewport; internal pipeline remains horizontally scrollable on mobile |

Run: `npm test`, `CHROMIUM_EXECUTABLE=/path/to/chromium python keyboard-browser-test.py`, and `CHROMIUM_EXECUTABLE=/path/to/chromium python recovery-browser-test.py`.
Reference: [W3C keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/), [Focus Visible](https://www.w3.org/WAI/WCAG21/Understanding/focus-visible), and [modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

Scope: keyboard behavior and focus visibility in the sampled workflow, with responsive viewport checks and existing recovery regression. Not a complete accessibility certification. No assistive-technology speech output or physical mobile device was tested. Other user flows and visual contrast need broader auditing before any WCAG claim.

**Result:** All table checks passed on both tested viewport sizes. The existing 38 Node tests and desktop/mobile callback-recovery regression also passed (including persisted and exported synthetic audit data). The mobile focus ring was initially partly clipped; explicit nearest-edge scroll restoration and a scroll margin corrected it, verified with a browser screenshot and bounding-box assertion.
