# Security Policy

## Security Principles
- Client code (Chrome extension and Lite CLI) never stores or ships third-party AI or payment secrets.
- Users can revoke and rotate their personal `vsp_live_...` API key immediately from `/billing`.
- Session cookies use `HttpOnly` and `SameSite=Lax` (plus `Secure` over HTTPS).

## Reporting a Vulnerability
Please report security issues privately to the repository owner instead of opening a public issue.
