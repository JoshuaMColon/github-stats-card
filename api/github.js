// api/github.js: my serverless function, answering GET /api/github?username=<login>
//
// The browser asks this function for a profile. The function calls GitHub with
// my token and sends back only the data the card needs. "Serverless" means I
// don't keep a server running: Vercel starts this function for each request.
//
// The token stays on the server. It lives in an env var (environment variable),
// so it can't show up in the page source, the network tab or the JavaScript
// bundle. Everything in the React app is public, which is why this function exists.
//
// I only use plain Node request/response methods (statusCode, setHeader, end),
// so the same file runs in Vite's dev server on my machine and on Vercel.

// Named imports from my data-shaping file.
import { isValidUsername, shapeProfile } from "../server/shape.js";

const GITHUB_API = "https://api.github.com";
const REQUEST_TIMEOUT_MS = 8000;

// Cache-Control headers tell browsers and CDNs (the servers between users and
// my function) whether, and for how long, they can reuse a stored answer
// instead of running the whole request again:
//   public                      any cache may store it, not just the visitor's browser
//   max-age=60                  the browser may reuse it for 60 seconds
//   s-maxage=300                Vercel's CDN may reuse it for 5 minutes
//   stale-while-revalidate=600  for 10 more minutes the CDN serves the stored answer
//                               instantly while it fetches a fresh one in the background
//   no-store                    never store this one
// Most repeat lookups are answered from a cache and never reach GitHub, which
// protects my rate limit and makes the card feel instant.
const CACHE_OK = "public, max-age=60, s-maxage=300, stale-while-revalidate=600";
// "User not found" is cached briefly too, so repeated typos don't cost API calls.
const CACHE_NOT_FOUND = "public, s-maxage=60";
// Errors that might fix themselves (a rate limit, GitHub being down) are never
// cached, or visitors would keep seeing them after GitHub recovers.
const CACHE_NONE = "no-store";

// Every answer leaves through this one helper, with a status code
// (res.statusCode), a JSON content type and a Cache-Control header
// (res.setHeader), and res.end() sends the JSON body.
function send(res, status, body, cacheControl) {
  res.statusCode = status;
  // .setHeader(name, value) adds a response header before the body is sent.
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cacheControl);
  // JSON.stringify() turns the object into JSON text, and .end() sends it and finishes the response.
  // Nothing can be added after .end().
  res.end(JSON.stringify(body));
}

// One request to GitHub. With my token GitHub allows 5,000 requests an hour;
// without it only 60 per IP, which runs out fast on a shared host. I only send
// the token if I have one, so the function still works on a machine with no .env.
function githubGet(path, token) {
  // Request headers sent to GitHub with every call.
  const headers = {
    // Ask for GitHub's current JSON format and pin the API version, so a future
    // GitHub change can't silently break my project.
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    // GitHub turns away anyone who doesn't say who they are.
    "User-Agent": "github-profile-stats-card",
  };
  // "Bearer <token>" is the standard way to send a token in the Authorization header.
  if (token) headers.Authorization = "Bearer " + token;
  // fetch() returns a Promise right away, a placeholder for the Response that
  // arrives later, and the caller awaits it.
  // AbortSignal.timeout() returns a signal that cancels the request by itself
  // after 8 seconds, so a slow GitHub can't leave the request hanging.
  return fetch(GITHUB_API + path, {
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

// Is this a rate-limit response? GitHub says "you're out of requests"
// in more than one way:
//   429 Too Many Requests, or
//   403 Forbidden plus proof it's a limit: x-ratelimit-remaining is "0", or a
//   Retry-After header is present.
// A plain 403 is something else (like a banned account), so I check carefully.
// Returns null if it isn't a rate limit, otherwise { resetAt }: when GitHub
// accepts requests again (or null if GitHub didn't say).
function rateLimit(response) {
  // response.headers.get() returns that
  // header's text, or null if it's missing.
  const remaining = response.headers.get("x-ratelimit-remaining");
  const retryAfter = response.headers.get("retry-after");
  const limited =
    response.status === 429 ||
    (response.status === 403 && (remaining === "0" || retryAfter !== null));
  if (!limited) return null;

  // Work out when GitHub will accept requests again.
  //   Retry-After is "seconds from now".
  //   x-ratelimit-reset is a Unix timestamp (seconds since 1 Jan 1970).
  // JavaScript dates use milliseconds, hence * 1000. The nested ternary reads:
  // use Retry-After if present, else the reset time, else null.
  // Number() converts header text like "1734567890" into a real number,
  // or NaN ("not a number") if it can't.
  const resetSeconds = Number(response.headers.get("x-ratelimit-reset"));
  const retrySeconds = Number(retryAfter);
  const resetAt = retryAfter
    ? // Date.now() reads the clock as milliseconds since 1970, and new Date(ms) turns a
      // milliseconds count into a Date object.
      new Date(Date.now() + retrySeconds * 1000)
    : resetSeconds
      ? new Date(resetSeconds * 1000)
      : null;
  // A bad header gives an "Invalid Date" (its time is NaN), so I check before
  // turning it into text.
  // .getTime() reads the date as milliseconds, Number.isNaN() is true if it's NaN,
  // and .toISOString() writes the date as standard UTC text.
  return {
    resetAt:
      resetAt && !Number.isNaN(resetAt.getTime())
        ? resetAt.toISOString()
        : null,
  };
}

// The handler itself. "export default" makes it the file's main export, and
// Vercel calls it for every request to /api/github (my Vite plugin does the
// same in the dev server). req is the incoming request; res is where I write my answer.
// "async" lets me use "await": it pauses only this request, not the whole server.
export default async function handler(req, res) {
  // Step 1: this endpoint only reads,
  // so anything but GET gets 405 Method Not Allowed, and the allow header says what works.
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(
      res,
      405,
      { error: "method_not_allowed", message: "Use GET." },
      CACHE_NONE,
    );
  }

  // Step 2: read the username from the query string (the part after ?).
  // req.url is /api/github?username=x on Vercel and /?username=x in the dev
  // server, so I only read the query string. 'http://localhost' is a placeholder
  // base because new URL() needs a full address. ?. skips .trim() if it's missing.
  // new URL() splits an address into its parts; .searchParams.get() returns one query
  // value (or null), and .trim() returns a NEW string with spaces shaved off both ends.
  const username = new URL(req.url, "http://localhost").searchParams
    .get("username")
    ?.trim();

  // Step 3: validate the username. A bad name gets 400 Bad Request (the caller sent
  // something wrong), before I spend an API call or put it in a URL.
  if (!isValidUsername(username)) {
    return send(
      res,
      400,
      {
        error: "invalid_username",
        message: "That is not a valid GitHub username.",
      },
      CACHE_NONE,
    );
  }

  // Step 4: read the token. process.env holds the server's env vars: from .env
  // in local development, from Vercel's project settings in production.
  // It never goes to the browser.
  const token = process.env.GITHUB_TOKEN;

  // If anything inside "try" throws (no network, timeout), execution jumps to
  // "catch" instead of the whole function crashing.
  try {
    // Step 5: send both GitHub requests at once. Promise.all() returns one Promise
    // that resolves when all of them finish (and rejects if any one fails), so the
    // wait is the slower request, not both added together.
    // [userResponse, reposResponse] unpacks the two results in order.
    // per_page=100 is GitHub's max, type=owner skips repos I only contribute to,
    // and sort=pushed brings the most recently active repos first.
    const [userResponse, reposResponse] = await Promise.all([
      githubGet("/users/" + username, token),
      githubGet(
        "/users/" + username + "/repos?per_page=100&type=owner&sort=pushed",
        token,
      ),
    ]);

    // Step 6: check for a rate limit first. A rate limit can look like a 403 and
    // would otherwise be misreported. 429 Too Many Requests goes back with
    // resetAt, so the card can show when GitHub accepts requests again.
    for (const response of [userResponse, reposResponse]) {
      const limit = rateLimit(response);
      if (limit) {
        return send(
          res,
          429,
          {
            error: "rate_limited",
            message: "GitHub is limiting requests right now.",
            resetAt: limit.resetAt,
          },
          CACHE_NONE,
        );
      }
    }

    // Step 7: user not found. GitHub answers 404 Not Found for a user who
    // doesn't exist, and I pass that straight through.
    if (userResponse.status === 404) {
      return send(
        res,
        404,
        {
          error: "not_found",
          message: 'No GitHub user called "' + username + '".',
        },
        CACHE_NOT_FOUND,
      );
    }

    // Step 8: did GitHub return an error? fetch() does NOT throw on error
    // statuses like 500; it only throws when there's no answer at all. So I check
    // response.ok, which is true only for 2xx. Anything else is GitHub's problem,
    // so I answer 502 Bad Gateway, log the real statuses for myself, and send the
    // browser a calm, generic message.
    if (!userResponse.ok || !reposResponse.ok) {
      // console.error() writes to the server's error log; it's for me,
      // never the visitor.
      console.error(
        "GitHub returned",
        userResponse.status,
        reposResponse.status,
      );
      return send(
        res,
        502,
        {
          error: "upstream_error",
          message: "GitHub returned an unexpected response.",
        },
        CACHE_NONE,
      );
    }

    // Step 9: success. response.json() reads and parses each body (also a Promise,
    // so I await both together), then I shape the data with shapeProfile and send
    // it with 200 OK and the long cache rule.
    // .json() reads the body text and returns a Promise of the parsed JavaScript object.
    const [user, repos] = await Promise.all([
      userResponse.json(),
      reposResponse.json(),
    ]);
    return send(res, 200, shapeProfile(user, repos), CACHE_OK);
  } catch (error) {
    // In the catch: the network failed or my 8-second timer ran out.
    // I only log the error's name, so nothing sensitive ends up in a log.
    // console.error() writes to the server's error log; it returns nothing.
    console.error("GitHub request failed:", error.name);
    // AbortSignal.timeout throws a TimeoutError, which I report as 504 Gateway
    // Timeout. Any other failure is 502 Bad Gateway.
    const timedOut = error.name === "TimeoutError";
    return send(
      res,
      timedOut ? 504 : 502,
      {
        error: "upstream_error",
        message: timedOut
          ? "GitHub took too long to answer."
          : "Could not reach GitHub.",
      },
      CACHE_NONE,
    );
  }
}

// This function is the only code that talks to GitHub: it validates the
// username, makes two requests in parallel with my token, turns every failure
// into a clear status code, and sends back only the shaped result with a cache
// header, so the token never reaches the browser.
