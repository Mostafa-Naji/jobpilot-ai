# JobPilot AI

An Arabic, right-to-left workspace for comparing job openings with a CV, preparing application drafts and tracking follow-ups. You review each draft and submit it yourself on the employer’s website.

![JobPilot AI dashboard with three sample roles, match scores and an application checklist](dashboard.png)

[Job comparison](jobs.png) · [Mobile view](mobile.png) · [Privacy and security](SECURITY.md)

## Run locally

Use **Node.js 24** and npm. The app starts with sample jobs and creates its SQLite database on first use. The demo needs no API keys or external accounts.

```sh
git clone https://github.com/Mostafa-Naji/jobpilot-ai.git
cd jobpilot-ai
npm ci
npm run dev
```

Open [127.0.0.1:3000](http://127.0.0.1:3000) and keep using the same browser and hostname to return to your workspace.

## Walk through the app

1. Open **مركز الـCV** and upload a sample TXT or text-based PDF. The parser needs at least 80 characters and accepts up to 8 MB and 10 PDF pages. Scanned documents need OCR first.
2. In **الفرص الذكية**, compare sample roles or refresh the job list from Remotive and Arbeitnow. Sample scores illustrate the interface. Imported jobs use keyword overlap with the active CV.
3. Open **طلبات التقديم** to prepare up to five drafts from imported roles or add a LinkedIn job URL manually. Review the cover letter and screening answers before approval.
4. Open the original listing, apply on the employer’s site and confirm submission yourself. Use **المقابلات** for practice questions and feedback.

Matching uses rules and skill dictionaries. Drafts use templates, and interview practice uses guided prompts. Review every suggestion for accuracy. The local edition does not call a hosted language model or submit applications automatically.

## Optional integrations

Copy `.env.example` to `.env.local` only when configuring an integration. Restart the server after edits.

- **Jobs** — Set `LIVE_JOBS=true` to refresh stale listings when the page loads. Manual refresh also contacts the feeds. Fetching jobs sends no CV text to the feeds.
- **Email** — Gmail and Outlook require your own OAuth application, an exact `APP_ORIGIN` matching the local browser URL, and a base64-encoded 32-byte `EMAIL_CRYPTO_KEY`. Register the callback path `/api/email/callback/gmail` or `/api/email/callback/outlook` under that origin. The inbox requests read access. Live OAuth is outside the automated test suite.

## Development

| Area | Implementation |
| --- | --- |
| Interface | Next.js App Router, React, TypeScript, Tailwind CSS |
| API | Route dispatcher in `app/api`, handlers in `server` |
| Data | Drizzle ORM, Node SQLite and the schema in `db` |
| Parsing | unpdf and local skill extraction in `lib` |

Run `npm run check` for linting, a production build and integration tests with a temporary database. Run `npm start` to serve the build locally.

This edition is designed for local use. See [SECURITY.md](SECURITY.md) before changing its access model.

Built by [Mostafa Naji](https://github.com/Mostafa-Naji).

## Sample CV

Use the [synthetic sample CV](examples/sample-cv.txt) to try skill extraction and job matching in the local demo.
