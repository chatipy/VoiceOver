# Security Policy

## Reporting a Vulnerability

If you discover a security issue in Voice Clone Studio, please do **not** open a public GitHub issue with exploit details. Instead, report it privately via GitHub Security Advisories ("Report a vulnerability" in the repository's Security tab).

Please include:
- A clear description of the issue and steps to reproduce it
- Affected files or endpoints
- Any suggested remediation

## Security Design Principles

- **Zero Required Secrets**: Voice Clone Studio does not require API keys or private credentials to run.
- **No Committed Credentials**: Never commit `.env` files, tokens, or personal voice recordings. Use `.env.example` as a template for optional runtime settings (`PORT`, `ALLOWED_ORIGIN`).
- **Strict File & Input Handling**: Audio uploads are restricted by extension/MIME type and size limits, and rendered outputs are served strictly from `studio_outputs/` with path confinement checks.
