# GitHub Profile Stats Card

Type a GitHub username and get a card with the avatar, bio, follower counts, top repositories by stars, and
a language breakdown. Loads [@JoshuaMColon](https://github.com/JoshuaMColon) by default.

Built with **React + Vite** and one **Vercel serverless function** that talks to the GitHub REST API. The
GitHub token stays on the server and is never sent to the browser.

## How it works

```text
Browser (React)  ->  /api/github?username=...  -> GitHub REST API
                     (serverless function,        /users/:name
                      holds GITHUB_TOKEN)         /users/:name/repos
Browser (React)  <-  small shaped JSON         <- big raw responses
```

- `api/github.js` validates the username, calls GitHub, handles errors, sets cache headers.
- `server/shape.js` turns GitHub's raw data into the few fields the card needs.
- `src/` is the React app: search box, loading skeleton, error messages, the card.

## Run it locally

```bash
npm install
cp .env.example .env    # then paste your token into .env
npm run dev
```

The app works without a token too, but GitHub then allows only 60 requests an hour.

## Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | server only | Fine-grained token with no extra permissions. Raises the rate limit from 60 to 5,000 requests an hour. |

## Deploy

Import the repo on Vercel (free Hobby plan), add `GITHUB_TOKEN` under Settings, Environment Variables, and
deploy.

## Notes

- Responses are cached at the edge for 5 minutes, so repeat lookups don't touch GitHub.
- Only the first 100 public repos are analyzed. Forks are ignored.