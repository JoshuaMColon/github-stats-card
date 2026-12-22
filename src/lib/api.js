// src/lib/api.js: the browser's only way to talk to my server. Components never
// call fetch directly; they all go through this one function, so exactly one
// place knows the URL, the response format, and how failures are described.

// ApiError "extends" JavaScript's built-in
// Error, so it can be thrown and caught like any error (message, stack trace),
// plus my own "kind" field the UI can switch on:
// not_found, rate_limited, invalid_username, upstream_error or network.
export class ApiError extends Error {
  // The constructor runs on "new ApiError(...)" and sets
  // its starting values. resetAt defaults to null, since most errors don't have one.
  constructor(kind, message, resetAt = null) {
    // super(message) runs Error's own constructor first (the parent class).
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    // Only rate-limit errors use this: when GitHub accepts requests again
    this.resetAt = resetAt;
  }
}

// Fetches the shaped profile for one username.
// "signal" comes from an AbortController (see useProfile.js); it lets the
// caller cancel the request while it's still running.
// "async" means it returns a Promise, and each "await" pauses this function,
// not the page.
export async function fetchProfile(username, signal) {
  // "let" (not const) because I assign it inside the try block.
  let response;
  // Step 1: send the request; the page keeps running while we wait.
  try {
    // The path is relative on purpose: it goes to the same site that served the
    // page, so there's no CORS to set up
    // and nothing secret in the URL. encodeURIComponent keeps odd characters from
    // breaking the query string. fetch returns a Promise of a Response.
    // fetch() returns a Promise of the Response; encodeURIComponent() returns a
    // URL-safe copy of the username.
    response = await fetch(
      "/api/github?username=" + encodeURIComponent(username),
      { signal },
    );
  } catch (error) {
    // fetch only throws when there's no answer at all (offline, server down) or
    // when the request was cancelled. A cancellation isn't a failure, so I pass it on
    // untouched and the hook ignores it.
    if (error.name === "AbortError") throw error;
    // No answer at all, so report it as a network error.
    throw new ApiError(
      "network",
      "Could not reach the server. Check your connection.",
    );
  }

  // Step 2: parse the response body. My function always answers with JSON, but a proxy
  // or crash could send an HTML error page, so .catch(() => null) turns a failed
  // parse into null instead of a confusing "Unexpected token <" error.
  // .json() returns a Promise of the parsed object, and .catch() is a
  // safety net under it: if unpacking fails, it returns my fallback (null) instead.
  const data = await response.json().catch(() => null);

  // Step 3: did the request succeed? fetch does NOT throw on 404 or 429; it hands
  // me the response either way. response.ok is true only for 2xx success codes.
  if (response.ok) return data;
  // Otherwise, throw an ApiError with the kind and message my server sent.
  // data?.error reads .error only if data isn't null, and ?? fills in safe
  // defaults when the body wasn't my JSON.
  throw new ApiError(
    data?.error ?? "upstream_error",
    data?.message ?? "Something went wrong.",
    data?.resetAt,
  );
}

// fetchProfile only talks to my own /api/github endpoint, never GitHub directly. It returns the data
// on success and otherwise throws one error type with a kind, so the UI can show the right message for
// each failure.
