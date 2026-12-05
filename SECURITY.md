# Privacy and security

## Scope

Run JobPilot on a trusted local computer. Both start commands bind to the loopback interface. The API checks the host and the origin of write requests. Keep this edition off public networks and reverse proxies. A public deployment needs authenticated accounts, authorization review, request limits and an explicit data retention policy.

## Local data

- A random HTTP-only cookie identifies a browser workspace for 30 days. Anyone with the cookie can use that workspace. Losing the cookie removes browser access but leaves records on disk.
- Uploaded CVs are parsed in memory. The database stores filenames, sizes, extracted skills and summaries. The original bytes and full extracted text are discarded. Use fictional data for demos.
- The optional local admin view is off by default. Setting `ADMIN_WORKSPACE_ID` to a workspace ID from the local session endpoint enables access to consented CV summaries and aggregate counts. Never share the session cookie.
- Application records, drafts, saved email addresses and synchronized message previews are stored locally in SQLite. OAuth tokens use AES-GCM. The database itself is not encrypted by the app. Protect the machine and backups.
- To reset all local workspaces, stop the server and move the entire `.data` directory to a secure backup location. Restart to initialize an empty database. An explicit `JOBPILOT_DATA_DIR` overrides this location.

## Secrets and reporting

Keep provider secrets in local environment variables. Never commit an environment file, token, CV or database. Revoke any exposed provider credentials immediately. Report issues privately to the maintainer, using synthetic data and redacted logs.
