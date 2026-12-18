# Local Business Inbox
A static sales inbox demo by Bhavya Joshi. All initial leads are fictional. No messaging, network requests, backend, credentials or database. Data persists in localStorage for the current browser and origin; clearing site data removes it. Not a secure CRM for sensitive records.

## Run
Open `index.html` in Chromium, or serve this folder with any static web host. For consistent origin-based storage, use `python -m http.server 8000` and open `http://localhost:8000`. No build or package installation is required for the app.

## CSV
Use the exact header `business,contact,status,followup,notes`. Status is New, Contacted, Qualified, Won or Lost. Follow-up is blank or YYYY-MM-DD. Duplicate review matches normalized business and contact; duplicate rows are unchecked by default. Import rejects the entire file if invalid. Export protects against spreadsheet formula injection by prefixing risky fields with an apostrophe, so those fields may not round-trip exactly. Export includes all leads. Reset replaces local data after confirmation.

## Tests
`node --test core.test.js` runs dependency-free unit tests. `python browser_test.py` runs integration checks with Python Playwright and Chromium at `/usr/bin/chromium`. CI runs unit tests on push and pull request. Local results: five unit tests passed; see browser test output when running integration checks. No remote CI or deployment is claimed.

## Deployment
Publish the directory as static files, with no build command. No real leads should be included in the repository. The demo does not send messages or synchronize across devices.
