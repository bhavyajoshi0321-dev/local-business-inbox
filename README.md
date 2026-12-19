# Fieldnote | Local Business Inbox

A browser-local sales desk by Bhavya Joshi. Try **Simulate an enquiry** → **Qualified** → **Use today** and **Save follow-up** → **Due now**. All sample records are fictional. Nothing is sent.

## Run
Open index.html in a browser or serve this folder with python -m http.server 8000. No runtime build, account, database, API key, app-origin network calls, or backend. Leads persist only for this browser and origin via localStorage; export before clearing site data. This demo is not a secure CRM for sensitive records.

## Design
Desktop keeps the queue beside the selected lead. On phones, details open in a distinct view with a back control. Search, stage filters and due follow-ups operate on the same local data. Deleting a lead shows a keyboard-accessible Undo action that stays until the next deletion, a reset, or a reload. This design draws on [Linear triage](https://linear.app/docs/triage) and [Front inbox workflows](https://help.front.com/en/articles/2157). core.js holds CSV, due status, and storage helpers; app.js wires browser interactions.

## CSV
Use business,contact,status,followup,notes as the exact header. Allowed stages: New, Contacted, Qualified, Won and Lost. Use blank or YYYY-MM-DD dates. Invalid files are rejected without changes. Duplicate review matches business and contact, ignoring case and extra spaces, with duplicates unchecked by default. Export includes all leads and prefixes spreadsheet formula-like fields with an apostrophe, so those fields may not round-trip exactly.

## Tests
- node --test core.test.js
- python -m pip install playwright and python -m playwright install chromium; then python browser_test.py. Optionally set CHROMIUM_PATH to an installed Chrome/Chromium binary and SCREENSHOTS to an output folder.

## Hosting
Publish the repository folder as static files, with no build command. The application uses relative asset URLs.
