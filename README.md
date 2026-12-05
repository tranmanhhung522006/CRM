# Truong Foods CRM — academic prototype

## Local demonstration
Use Node.js 22 or later. In PowerShell, run:

```powershell
Copy-Item .env.example .env
notepad .env
npm start
```

Set OPENAI_API_KEY in `.env` for live analysis. Open http://127.0.0.1:3000 and click Sign in. Local JSON mode requires no external npm package. Without a key, CRM records and workflows operate normally and AI requests show a configuration error. To reset local data, stop the server and delete data.json. Never commit .env or enter real customer information.

## Optional hosted demonstration (Render and Neon)
This is a demonstration environment, not the proposed enterprise deployment. Use a dedicated Neon PostgreSQL database and copy its TLS-enabled connection string into DATABASE_URL. The server initializes one JSONB state row for synthetic demo data; this is not a normalized production database. Create a Render Web Service from this repository (or use render.yaml), select the Free instance plan, build `npm install && npm test`, start `npm start`. Set DATABASE_URL, OPENAI_API_KEY, and optionally OPENAI_MODEL and OPENAI_REQUEST_LIMIT in the Render environment. Render supplies PORT and RENDER. The app binds to 0.0.0.0 on Render. The welcome screen has a one-click Sign in button; no account or password is required. This is not authentication: the page and API are publicly accessible and demo records are shared. Use HTTPS and one instance. Enable paid AI only during a controlled demonstration and remove the key afterward. Do not expose live customer data. Turn the demo off after assessment and monitor API spending. The optional database and hosted mode require the `pg` dependency installed by the build step. No cloud account or API key is included; the hosted connection and deployment have not been live-tested.

## Demonstration sequence
1. Dashboard: reconcile the eight synthetic customers, twelve sample orders and eight feedback records.
2. Customers: add a synthetic record; verify rule-based segmentation.
3. Orders: update an order through allowed transitions.
4. Feedback: enter a synthetic comment without personal information; analyze it.
5. AI Analysis: review sentiment, categories, priority, department and recommendation; approve or reject. Only approved negative/mixed feedback contributes to category counts (once per category per item).
6. Product Improvement: generate and save an R&D proposal with its issue-count snapshot. Proposals are not executed automatically.
7. Marketing: generate a segment-based draft and record approval or rejection. No campaign is sent.
8. Settings: verify storage, key configuration and request usage; configured does not mean a live connection was verified.

## Controls and limitations
Server-side credentials; strict OpenAI output schema and validation; timeout; configurable request limit (OPENAI_REQUEST_LIMIT, default 40 requests over the lifetime of the hosted demo database, or per local process session; failed upstream requests also consume an allowance; not a monetary cap); human approval; no autonomous changes to orders or campaigns. Sample data only. The welcome button is only a navigation step; there is no authentication, and anyone who can access the demo may change its synthetic records or consume its remaining AI allowance. Enterprise RBAC, MFA, MDM, integration with real POS/ERP/Zalo and a production database remain proposed. Use a single hosted instance; persistent data is shared among demo users. Configure an API budget and monitor charges.

## Tests
`npm test` runs automated test groups: schema and aggregation checks, local HTTP workflows, persistence and open-demo access, and an isolated simulated AI lifecycle. The simulated API checks rejection, approval, draft generation and invalid/refused output handling; they do not use a live API. `node --test integration.test.mjs` runs the two HTTP test groups. Live AI, Neon and Render must be tested with valid credentials before presenting them as verified.

## References
- https://developers.openai.com/api/docs/guides/structured-outputs
- https://render.com/docs/web-services
- https://neon.com/docs/connect/connect-from-any-app

## Release acceptance
Run `npm test`, open all nine navigation sections on a desktop and phone, check customer filters and order transitions, then test live analysis, rejection/re-analysis, approval, improvement persistence, and campaign approval with synthetic data. For the hosted version verify one-click entry, HTTPS, restart persistence in Neon (including AI request count), and health endpoint. The demo is single-instance only. Do not enter API keys in the interface or commit them to GitHub.

## Data entry and reset (v1.3)
Add or edit customers and products, then create an order from an active product. New order quantity and unit price are stored as a snapshot; delivery increments the customer's completed purchase count exactly once. Legacy records retain original totals and do not receive invented quantities or feedback customer links. New feedback requires a customer and product. Linked customers/products cannot be deleted; products can be made inactive. Settings → Load sample data / Start from empty replaces all shared synthetic records after confirmation. AI usage is not reset. This public no-authentication prototype allows anyone with access to modify or reset its shared data; do not use it for real data or leave it public after assessment.
