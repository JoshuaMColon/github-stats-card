// src/components/ErrorState.jsx: the message shown when the lookup fails.

// The same Button component, used here for "Try again".
import Button from './Button.jsx'

// A lookup table with one friendly message per kind of failure: user not
// found (404), rate limited (429) and GitHub down (502) each get their own
// wording. The keys match the
// "error" values my server sends (plus "network", which comes from api.js).
// "retry" says whether to offer Try again. It's only offered when trying again
// could actually help; retrying a misspelled name never will.
// One object means a new kind of error is one new entry, not another if/else.
const COPY = {
  not_found: { title: 'User not found', hint: 'Double-check the spelling and try again.',
  retry: false },
  invalid_username: {
    title: 'This is not a valid username',
    hint: 'GitHub usernames use letters, numbers and single hyphens, up to 39 characters.',
    retry: false,
  },
  rate_limited: {
    title: 'GitHub rate limit reached',
    hint: 'GitHub only allows so many lookups per hour.',
    retry: true,
  },
  network: { title: 'Connection problem', hint: 'The server could not be reached.', retry:
  true },
  upstream_error: { title: 'GitHub had a problem', hint: 'Nothing is wrong on your side.',
  retry: true },
}

// Turns an ISO date string
// into a short local time like "10:42 AM". The [] means "use the visitor's own
// locale", so the format matches their settings.
function formatTime(iso) {
  // new Date(iso) turns the text into a date object, and .toLocaleTimeString() is a clock set
  // to the visitor's region: it returns text like "10:42 AM" in their own format.
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

// Props passed in by App: error (the ApiError from api.js) and onRetry
// (a function from App).
export default function ErrorState({ error, onRetry }) {
  // Step 1: look up the message for this error kind.
  // COPY[error.kind] reads the entry whose key is the error's kind, and if the
  // kind is unknown, ?? falls back to the generic message, so nothing shows blank.
  const copy = COPY[error.kind] ?? COPY.upstream_error
  // Step 2: for rate limits with a
  // known reset time, add "Try again after 10:42 AM." The ternary
  // (condition ? a : b) gives the sentence or an empty string.
  const resetNote = error.kind === 'rate_limited' && error.resetAt ? ' Try again after ' +
  formatTime(error.resetAt) + '.' : ''

  return (
    // role="alert" makes screen
    // readers read the message as soon as it appears.
    <div className="notice" role="alert">
      <div className="notice__icon" aria-hidden="true">
        !
      </div>
      <h2 className="notice__title">{copy.title}</h2>
      <p className="notice__hint">{copy.hint + resetNote}</p>
      {/* The retry button only shows when retrying can help:
          with &&, if copy.retry is false React renders nothing, and if it's true
          it renders the button. onRetry comes from App and repeats the last lookup. */}
      {copy.retry && (
        <Button variant="ghost" tip="Send the request again" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

// Every failure has a kind, and ErrorState maps each kind to a title, a hint and whether retrying makes sense.
// For rate limits it even shows the time GitHub will accept requests again.