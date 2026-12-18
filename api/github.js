// api/github.js: my serverless function, answering GET /api/github?username=<login>
//
// Think of it like an NPC quest-giver: the browser asks it for a profile, the
// NPC walks to the guild hall (GitHub) with my guild pass (the token), and comes
// back with only the loot the card needs. "Serverless" means I don't keep a
// server running: Vercel spawns this function per request and de-spawns it after.
//
// The guild pass never leaves the NPC's pocket. It lives in an env var
// (environment variable) on the server, so it can't show up in the page source,
// the network tab or the JavaScript bundle. Everything in the React app is
// public, which is the whole reason this function exists.
//
// Like writing a Blueprint that works in both PIE and a packaged build, I only
// use plain Node request/response methods (statusCode, setHeader, end), so the
// same file runs in the Vite dojo on my machine and in the Vercel arena.

// Named imports from my loot-sorting file.
import { isValidUsername, shapeProfile } from "../server/shape.js";

const GITHUB_API = "https://api.github.com";
const REQUEST_TIMEOUT_MS = 8000;

// Cache-Control headers are save points. They tell browsers and CDNs (the
// servers between users and my function) whether, and for how long, they can
// reload an answer instead of replaying the whole request:
//   public                      any cache may keep the save, not just the player's browser
//   max-age=60                  the browser may reuse it for 60 seconds
//   s-maxage=300                Vercel's CDN may reuse it for 5 minutes
//   stale-while-revalidate=600  for 10 more minutes the CDN loads the old save
//                               instantly while it makes a fresh one in the background
//   no-store                    never save this one
// Most repeat lookups load from a save and never reach GitHub, which protects my
// rate limit and makes the card feel instant.
const CACHE_OK = "public, max-age=60, s-maxage=300, stale-while-revalidate=600";
// "Player not found" gets a short save too, so repeated typos don't cost API calls.
const CACHE_NOT_FOUND = "public, s-maxage=60";
// Like never autosaving mid-death: errors that might fix themselves (an empty
// stamina bar, the guild hall going down) are never cached, or players would
// keep seeing them after GitHub recovers.
const CACHE_NONE = "no-store";

// Like every quest reward coming through the same reward screen: each answer
// leaves through here with a status code (res.statusCode), a JSON content type
// and a save-point rule (res.setHeader), and res.end() sends the JSON body.
function send(res, status, body, cacheControl) {
  res.statusCode = status;
  // .setHeader() sticks a shipping label (a name and a value) on the box before it goes out.
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cacheControl);
  // JSON.stringify() packs the object into JSON text, and .end() seals the box and sends it.
  // Nothing can be added after .end().
  res.end(JSON.stringify(body));
}

// One trip to the guild hall. With the guild pass GitHub gives me 5,000 requests
// an hour; without it only 60 per IP, like a guest pass that runs out fast on a
// shared host. I only show the pass if I have one, so the function still works
// (slowly) on a machine with no .env.
function githubGet(path, token) {
  // Headers are like the paperwork the NPC hands over at the front desk.
  const headers = {
    // Ask for GitHub's current JSON format and pin the API version, like locking
    // an engine version so an update can't silently break my project.
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    // GitHub turns away anyone who doesn't say who they are.
    "User-Agent": "github-profile-stats-card",
  };
  // "Bearer <token>" is the standard way to flash the guild pass.
  if (token) headers.Authorization = "Bearer " + token;
  // Like sending a shadow out to scout: fetch() returns a Promise right away,
  // a placeholder for the Response that arrives later, and the caller awaits it.
  // AbortSignal.timeout() recalls the shadow automatically after 8 seconds.
  // fetch() returns a Promise of a Response; AbortSignal.timeout() returns a signal that
  // cancels the request on its own when the timer runs out.
  return fetch(GITHUB_API + path, {
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

// I this the empty-stamina-bar message? GitHub says "you're out of requests"
// in more than one way:
//   429 Too Many Requests, or
//   403 Forbidden plus proof it's a limit: x-ratelimit-remaining is "0", or a
//   Retry-After header is present.
// A plain 403 is something else (like a banned account), so I check carefully.
// Returns null if it isn't a rate limit, otherwise { resetAt }: when the
// stamina bar refills(or null if GitHub didn't say).
function rateLimit(response) {
  //Like reading one line off a shipping label: response.headers.get() returns that
  // header's text, or null if it's missing.
  const remaining = response.headers.get("x-ratelimit-remaining");
  const retryAfter = response.headers.get("retry-after");
  const limited =
    response.status === 429 ||
    (response.status === 403 && (remaining === "0" || retryAfter !== null));
  if (!limited) return null;

  // Like a cooldown timer: work out when the player can go again.
  //   Retry-After is "seconds from now".
  //   x-ratelimit-reset is a Unix timestamp (seconds since 1 Jan 1970).
  // JavaScript dates use milliseconds, hence * 1000. The nested ternary reads:
  // use Retry-After if present, else the reset time, else null.
  // Number() is a currency exchange: it turns header text like "1734567890" into a real
  // number, or Nan ("not a number") if it can't.
  const resetSeconds = Number(response.headers.get("x-ratelimit-reset"));
  const retrySeconds = Number(retryAfter);
  const resetAt = retryAfter
    ? // Date.now() reads the clock as milliseconds since 1970, and new Date(ms) turns a
      // milliseconds count into a date object, like stamping a time on a save file.
      new Date(Date.now() + retrySeconds * 1000)
    : resetSeconds
      ? new Date(resetSeconds * 1000)
      : null;
  // A corrupted header gives an "Invalid Date" (its time is NaN), like a broken
  // save file, so I check before turning it into text.
  // .getTime() reads the date back as milliseconds, Number.isNaN() spots a broken save
  // (true if it's NaN), and .toISOString() writes the date as standard UTC text.
  return {
    resetAt:
      resetAt && !Number.isNaN(resetAt.getTime())
        ? resetAt.toISOString()
        : null,
  };
}

// The quest-giver itself. "export default" makes it the file's main export, and
// Vercel calls it for every request to /api/github (my Vite plugin does the same
// in the dojo). req is the incoming request; res is where I write my answer.
// "async" lets me "await" things, pausing only this quest, not the whole server.
export default async function handler(req, res) {
  // Step 1: like a vendor that only buys, never sells. This endpoint only reads,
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

  // Step 2: read the quest request, the username from the query string (after ?).
  // req.url is /api/github?username=x on Vercel and /?username=x in the dev
  // server, so I only read the query string. 'http://localhost' is a placeholder
  // base because new URL() needs a full address. ?. skips .trim() if it's missing.
  // new URL() is a GPS splitting an address into parts; .searchParams.get() returns one query
  // value (or null), and .trim() returns a NEW string with spaces shaved off both ends.
  const username = new URL(req.url, "http://localhost").searchParams
    .get("username")
    ?.trim();

  // Step 3: the gate guard. A bad name gets 400 Bad Request (the caller sent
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

  // Step 4: grab the guild pass from the locked chest. process.env holds the
  // server's env vars: .env in my dojo, Vercel's project setting in the arena.
  // It never goes to the browser.
  const token = process.env.GITHUB_TOKEN;

  // try/catch is like a checkpoint: if anything inside "try" throws (no network,
  // timeout), I land in "catch" instead of the whole function crashing.
  try {
    // Step 5: send two shadows to scout at once. Promise.all waits until both
    // come back, so the wait is the slower trip, not both trips added up.
    // [userResponse, reposResponse] unpacks the two results in order.
    // per_page=100 is GitHub's max, type=owner skips repos I only contribute to,
    // and sort=pushed brings the most recently active repos first.
    // Promise.all() is a raid party ready check: it returns one Promise that waits for
    // every member to report back, and fails as soon as any one of them fails.
    const [userResponse, reposResponse] = await Promise.all([
      githubGet("/users/" + username, token),
      githubGet(
        "/users/" + username + "/repos?per_page=100&type=owner&sort=pushed",
        token,
      ),
    ]);

    // Step 6: check the stamina bar first. A rate limit can look like a 403 and
    // would otherwise e misreported. 429 Too Many Requests goes back with
    // resetAt, so the card can show when the bar refills.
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

    // Step 7: player not found. GitHub answers 404 Not Found for a user who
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

    // Step 8: is the guild hall server down? fetch() does NOT throw on error
    // statuses like 500; it only throws when there's no answer at all. So I check
    // response.ok, which is true only for 2xx. Anything else is GitHub's problem,
    // so I answer 502 Bad Gateway, log the real statuses for myself, and send the
    // browser a calm, generic message.
    if (!userResponse.ok || !reposResponse.ok) {
      // console.error() is a red line in the output log, like Unreal's: it's for me,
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

    // Step 9: quest complete. response.json() reads and parses each body (also a
    // Promise, so I await both together), then I sort the loot with shapeProfile
    // and send it with 200 OK and the long save-point rule.
    // .json() is unpacking the loot crate: it reads the body text and returns a Promise of
    // the parsed JavaScript object.
    const [user, repos] = await Promise.all([
      userResponse.json(),
      reposResponse.json(),
    ]);
    return send(res, 200, shapeProfile(user, repos), CACHE_OK);
  } catch (error) {
    // Back at the checkpoint: the network failed or my 8-second timer ran out.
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

// This function is my quest-giver. It's the only code that talks to GitHub:
// it validates the username, makes two requests parallel with my token, turns every
// failure into a clear status code, and sends back only the shaped result
// with a cache header, so the token never reaches the browser.
