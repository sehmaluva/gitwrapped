# GitWrapped

Your GitHub year, on one page. Sign in, and GitWrapped reads your public contribution history and lays out the commits, pull requests, reviews, languages, streaks, and repositories that made up the year. You can scroll the recap or step through it as a story and share a snapshot.

It only asks GitHub for the `read:user` scope. That is enough for your public profile and for the public contribution data behind the page. It does not ask for repository access.

## Features

- GitHub sign-in, limited to your public profile
- Totals for contributions, commits, pull requests, reviews, and issues
- Languages you actually wrote, weighted by the repos you committed to
- The repositories you spent the most time in
- Contribution calendar, streaks, and your busiest day and month
- A story you can click through
- Share or download a picture of the recap
- Links to Gitista and committers.top when your profile location maps to a country

## Preview

A screenshot of the wrapped page belongs here. Save a capture as `docs/preview.png` and drop it in below this note.

`![GitWrapped preview](docs/preview.png)`

## Tech stack

- [Next.js 16](https://nextjs.org/) (App Router) and React 19
- [next-auth](https://next-auth.js.org/) v4, GitHub provider
- GitHub's GraphQL API via [`@octokit/graphql`](https://github.com/octokit/graphql.js)
- Tailwind CSS 4
- Recharts, Framer Motion, and modern-screenshot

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

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign in, and you land on `/wrapped`.

On the GitHub OAuth app, turn on expiring user tokens if you see that option. Sessions here last 15 minutes. An expiring GitHub token means a stolen token dies on its own.

## Deployment

Set the same four variables from `.env.example` on the host. `NEXTAUTH_URL` is the public `https` origin. Add `https://your-domain/api/auth/callback/github` as a callback URL on the OAuth app. Leave `NEXTAUTH_DEBUG` unset.

Vercel doesn't need extra config. Anywhere else, `npm run build` and `npm start` are enough, as long as the process can reach `https://api.github.com`.

If this app used to request the `repo` scope, revoke the old user tokens from the OAuth app settings after you deploy. Those tokens could read and write private repositories, and older versions of this app put the access token in the browser session. Rotate `NEXTAUTH_SECRET` at the same time so old session cookies can't be decrypted. Everyone signs in again. That's the point.

## Security

Vulnerabilities should be reported in private. The process is in [SECURITY.md](SECURITY.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
