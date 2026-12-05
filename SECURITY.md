# Security Policy

## Supported Versions

The project is under active development. Security fixes should target the active development branch.

## Reporting A Vulnerability

Do not open public issues for secrets, authentication bypasses, data exposure, payment issues, or infrastructure vulnerabilities.

Report security concerns privately to the repository maintainers with:

- Affected application: backend, web, or mobile.
- Steps to reproduce.
- Expected and actual behavior.
- Potential impact.
- Suggested mitigation, if known.

## Secret Handling

- Never commit `.env` files.
- Use `.env.example` files for placeholder configuration only.
- Rotate any credential that may have been exposed.
- Keep payment, email, Cloudinary, database, JWT, and AI provider credentials outside source control.
