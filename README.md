# GitWrapped

Your GitHub year, printed like a poster. The default issue is the current calendar year. Sign in for your own, or open a public page for anyone.

It only asks GitHub for the `read:user` scope. Public pages use a separate server token and never the visitor's session.

## Features

- Year picker. The current year is the default, and you can step back.
- A year-over-year slide that compares the same dates when this year is still open, and full years when it is not.
- Commits, pull requests, reviews, issues, and a clearly labeled snapshot of stars on your public repos. Stars are not "stars earned this year." GitHub does not hand that over cleanly.
- A habit nickname only when the timed commits actually support it.
- Languages as a shelf, with the real rounded shares.
- Longest streak, loudest date, a coding clock from commit timestamps, and the messiest sampled commit message if one earns it.
- Square (1080×1080) and story (1080×1920) cards, plus X, LinkedIn, and WhatsApp links with a caption.
- Public URL `/u/<username>/<year>`, an Open Graph image, and an SVG badge.

## Preview

The issue is paper, ink, and one red. Fraunces for the big type, IBM Plex Mono for the numbers.

![Landing](docs/screenshots/01-landing.png)

![Habit slide](docs/screenshots/06-habit.png)

![Share card](docs/screenshots/full-summary-square.png)

## Badge

```md
[![GitWrapped](https://your-domain/api/badge/sehmaluva?year=2026)](https://your-domain/u/sehmaluva/2026)
```

Swap the domain and the year. The badge is an SVG of public totals.

## Tech stack

- [Next.js 16](https://nextjs.org/) (App Router) and React 19
- [next-auth](https://next-auth.js.org/) v4, GitHub provider
- GitHub's GraphQL API via [`@octokit/graphql`](https://github.com/octokit/graphql.js)
- Tailwind CSS 4
- Framer Motion and modern-screenshot

## Local setup

Node.js 20 or newer.

```bash
git clone https://github.com/sehmaluva/gitwrapped.git
cd gitwrapped
npm install
cp .env.example .env.local
```

Fill in `.env.local`. The variable names and comments live in [`.env.example`](.env.example).

### GitHub OAuth app

1. Create an OAuth app at [github.com/settings/developers](https://github.com/settings/developers).
2. Homepage URL: `http://localhost:3000` while you're developing, or your real origin once you deploy.
3. Authorization callback URL: `http://localhost:3000/api/auth/callback/github` (swap the origin when you deploy). It has to match `NEXTAUTH_URL`.
4. This app requests one scope: `read:user`. Don't add `repo`, `public_repo`, or `user:email`. `repo` would hand the app your private repositories, and nothing here reads them.
5. Put the client id in `GITHUB_ID` and a generated client secret in `GITHUB_SECRET`.
6. Create a session secret and put it in `NEXTAUTH_SECRET`:

   ```bash
   openssl rand -base64 32
   ```

7. Set `NEXTAUTH_URL` to the same origin, with no trailing slash. Use `http://localhost:3000` locally and `https://…` in production.
8. Public pages (`/u/...`, the badge, the link preview) need `GITHUB_READ_TOKEN`: a GitHub token that can read public data. A fine-grained token with public repository read access is enough. It stays on the server. Do not prefix it with `NEXT_PUBLIC_`.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in and you land on `/wrapped`. Or skip sign-in and open `/u/sehmaluva/2026`.

On the GitHub OAuth app, turn on expiring user tokens if you see that option. Sessions here last 15 minutes. An expiring GitHub token means a stolen token dies on its own.

## Deployment

Set the variables from `.env.example` on the host, including `GITHUB_READ_TOKEN` if public pages should work. `NEXTAUTH_URL` is the public `https` origin. Add `https://your-domain/api/auth/callback/github` as a callback URL on the OAuth app. Leave `NEXTAUTH_DEBUG` unset.

Vercel doesn't need extra config. Anywhere else, `npm run build` and `npm start` are enough, as long as the process can reach `https://api.github.com`.

If this app used to request the `repo` scope, revoke the old user tokens from the OAuth app settings after you deploy. Those tokens could read and write private repositories, and older versions of this app put the access token in the browser session. Rotate `NEXTAUTH_SECRET` at the same time so old session cookies can't be decrypted. Everyone signs in again. That's the point.

## Security

Vulnerabilities should be reported in private. The process is in [SECURITY.md](SECURITY.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
