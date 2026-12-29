# DCC training analytics setup (Google Analytics 4)

This site uses standard GA4 and browser-local processing only. There is no paid infrastructure or data warehouse. Do not enable billing, advertising features or BigQuery export.

## Before activating collection

1. Obtain DCC approval for optional, non-identifying analytics, including assessment performance data. Use an institutional Google account/property if required.
2. Create a GA4 property and a Web data stream for https://osw0-blanco.github.io/dcc-tech-training/.
3. In Admin → Data streams → Web stream, turn **Enhanced measurement off**, including form interactions, site search, outbound clicks and page changes. The training application explicitly emits only the allowed events. Disable advertising personalization, Google signals and ad integrations; configure appropriate retention and access under institutional policy.
4. Copy the **Measurement ID** (G-...). This identifier is public, not a secret. Do not provide passwords, API secrets or OAuth tokens.
5. Change analytics-config.js to the approved ID and set approved to true only after the prerequisites are met. With the shipped blank ID and false approval flag, no Google scripts load and no data is sent.
6. GA4 loads only when a learner explicitly opts in. Declining, using instructor mode or withdrawing permission stops application analytics. No training-related name, credential, document, email content, search term or certificate display name is included in event parameters. GA4 may use pseudonymous cookie and device data; do not interpret reports as an attendance roster.

## Register report fields in GA4

Admin → Data display → Custom definitions:

| Display name | Scope/type | Parameter |
|---|---|---|
| Training module | Event dimension | module_id |
| Assessment result | Event dimension | assessment_result |
| Assessment score percent | Custom metric, standard unit | score_percent |

The custom metric is the SUM of percentages across assessment attempts. When deriving the average, divide that sum by the corresponding assessment_complete event count (never by unique users). Registration is not retroactive; allow processing time.

## Event definitions

| Event | Parameters | Meaning |
|---|---|---|
| page_view | canonical page location only | One per page load after consent, student mode only |
| module_start | module_id | First module visit per page load while tracking |
| module_complete | module_id | First completion recorded in learner progress; reset permits another |
| assessment_complete | score_percent, assessment_result (pass/fail) | Eligible completed final-assessment attempt |
| certificate_generated | none | First recorded eligible certificate view per local progress record |
| certificate_print_requested | none | Print action requested, not physical printer success |

All events are optional and client-side. Blocking, consent, training resets, multiple devices, report processing and browser behavior affect counts; do not treat them as exact student records. No historical activity is backfilled. Instructor previews are excluded from these explicit events.

## Instructor reporting

Create a GA4 Explore free-form report with Event name, Training module and Assessment result as rows; Event count and Assessment score percent as values. Filter to training events listed above (exclude totals/subtotals and ensure rows aren't truncated). Export CSV. If the GA export format varies, copy aggregate rows into the downloadable blank CSV template on the instructor dashboard. Obtain **Total users** for the exact same date range from GA4's reporting overview, not the sum of daily or event user counts.

Open instructor-analytics.html. Import the aggregate event CSV and enter Total users and reporting dates. The dashboard calculates module starts, completions, assessment attempts, pass rate, average score, certificates and print requests. Reports remain in the current browser tab and are not posted to GitHub Pages or Google. The viewer is public code, not a signed-in admin portal; only authorized instructors with access to private GA4 exports can see their own imported data.

For a live, continuously updated private dashboard, create a **Looker Studio** report using the native Google Analytics connector, attach the approved GA4 property, use Total users and the custom metrics/dimensions above, and restrict sharing to approved DCC instructors. Do not publish the report or embed it in the public website. No backend credentials should be stored in this repository.

## Verification
Use consented synthetic test activity only in a designated property or debug environment. Check Admin → DebugView or Realtime for the allowed events, then use standard reports once processed. Verify no requests before consent, no requests for instructor-mode activity or after withdrawal, and no names or other entered text in event payloads.
