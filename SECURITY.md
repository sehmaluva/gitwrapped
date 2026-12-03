# Security policy

## Reporting a vulnerability

Please don't file a public GitHub issue for a security problem.

Report it privately here:

https://github.com/sehmaluva/gitwrapped/security/advisories/new

If that form isn't available yet, enable private vulnerability reporting (Settings → Advanced Security, or Settings → General → Security on a public repo) and send the report to the address on the [sehmaluva](https://github.com/sehmaluva) GitHub profile. Mention this file so it's obvious what the mail is about.

Say what you found, how to reproduce it, and what you think the impact is. Please wait until a fix is out before writing it up in public.

## What happens next

You'll get a reply once the report is seen. Fixes go out on `main` when they're ready. There is no bug bounty.

## Supported versions

Only the current `main` branch gets security fixes.

## Scope

In scope: the GitHub OAuth flow, session cookies, the stats API, and how GitHub access tokens are stored.

Out of scope: data GitHub already shows publicly, and the third-party ranking sites this app links to (Gitista, committers.top).
