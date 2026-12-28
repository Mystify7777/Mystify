# M04 Recruiter review (#302)

Five Claude design reviews covered reflow and focus, the introduction, project evidence, the résumé and contact recovery. The implementation shares the existing Quick Access preferences, card models and contact handler with desktop. This keeps dismissal, reset and delivery behavior consistent across sizes.

- The compact introduction stays visible after dismissal. The action row can wrap at enlarged text sizes.
- Home uses the SIH 2024 credential record's participant wording. The published résumé uses "Grand Finalist". The plain text download preserves the PDF wording. Refresh both files together when the résumé changes.
- Project contributions summarize the authored case studies. Proof links and deployment status come from project data. Check external destinations when updating a case study.
- Contact keeps a failed draft in memory. Unchanged inbox retries reuse the submission ID. This guarantee does not extend to third-party webhooks.

## Evidence

Run e2e/recruiter.e2e.mjs for first visits at 320×568, 390×844 and desktop, plus enlarged text and reset. The browser tests intercept contact requests. They check the client journey without delivering a real message. See [device checks](device-checks.md) for work that requires a person or a configured inbox.
