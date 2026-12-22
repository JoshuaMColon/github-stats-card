// server/shape.js: turning GitHub's data into card data ("shaping").
//------------------------------------------------------------------------------
// GitHub's /users and /repos responses are enormous: 30+ fields on a user and
// 100+ on every repo. The card needs about a dozen values, so I boil everything
// down here on the server before anything goes to the browser. That keeps the
// payload small, keeps the React code simple, and means the front end never
// depends on GitHub's raw response format. If GitHub renames a field, I fix it
// in this one file.
//------------------------------------------------------------------------------
// Every function here is a "pure function": the same input always gives the
// same output, and nothing outside the function is touched (no network, no
// process.env, no changing the data passed in). That's on purpose, because pure
// functions are the easiest code to test. I can feed them plain objects.
//------------------------------------------------------------------------------

// Constants in CAPITALS are settings I chose. Naming them explains the numbers
// and lets me change them in one place.
// How many repos the card lists, and how many languages get their own slice.
const TOP_REPO_COUNT = 5;
const MAX_LANGUAGES = 6;

// A regular expression (regex) is a pattern for matching text. This one is
// GitHub's own rule for usernames: 1 to 39 characters, letters, digits and single
// hyphens, and it can't start or end with a hyphen. Piece by piece:
//   ^                  the match must start at the very beginning of the text
//   [a-z\d]            one letter (a-z) or digit (\d). This is the first character.
//   (?: ... )          a group, so the {0,38} after it repeats the whole group
//   [a-z\d]            ...each next character is a letter or a digit,
//   |-(?=[a-z\d])      ...or a hyphen, but only if a letter or digit comes right
//                      after it ((?= ) "looks ahead" without using it up). That
//                      blocks "--" and a hyphen at the end.
//   {0,38}             the group can repeat 0 to 38 times (1 + 38 = 39 max)
//   $                  the match must reach the very end of the text
//   /i                 ignore case, so capital letters are fine too
const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

// The username is typed by a stranger and ends up inside a URL that my server
// requests with my token attached, so if I let something like "../orgs/x"
// through, a caller could send my request somewhere I never intended.
// This allow-list check blocks that, and saves a wasted API call. "export" lets
// api/github.js use it.
export function isValidUsername(value) {
  // && only runs the right side if the left is true, so null, undefined and
  // numbers fail the typeof check before .test() runs the regex.
  // regex.test(text) checks the text against the pattern and returns true or
  // false, the same as in plain JavaScript. It never changes the text.
  return typeof value === "string" && USERNAME_PATTERN.test(value);
}

// Forks are copies of other people's repos, so I filter them out before
// counting anything.
// .filter() returns a NEW array with only the items that pass the check, and
// never changes the original array. No "export", so this helper stays private
// to this file.
function ownRepos(repos) {
  return repos.filter((repo) => !repo.fork);
}

// Top repos by stars. "limit = TOP_REPO_COUNT" is a default parameter,
// so it's 5 unless the caller asks for a different number.
export function pickTopRepos(repos, limit = TOP_REPO_COUNT) {
  // Drop the forks, sort the rest by stars, keep the top five, and keep only
  // the fields the card shows. Each
  // method in this chain works on the array the previous one returned.
  // Step 1: ownRepos() drops forks and hands me a fresh array, so sorting it
  //         never messes with the caller's original data.
  return (
    ownRepos(repos)
      // Step 2: sort by stars, with tiebreakers. .sort() takes a comparator:
      //         negative puts (a) first, positive puts (b) first, 0 is a tie.
      //         b - a on stars puts the most stars on top; on a tie, || falls
      //         through to the most recently pushed repo, then alphabetical.
      // .sort() rearranges THIS array in place (and returns it),
      // using my compare function to decide who goes first. That's why I sort a fresh copy.
      .sort(
        (a, b) =>
          b.stargazers_count - a.stargazers_count ||
          // ISO dates like "2026-06-01T00:00:00Z" sort correctly as plain text.
          // ?? '' covers repos that were never pushed.
          // .localeCompare() returns a negative number, 0 or a positive number to say
          // which string comes first, in dictionary order.
          (b.pushed_at ?? "").localeCompare(a.pushed_at ?? "") ||
          a.name.localeCompare(b.name),
      )
      // Step 3: keep only the top five. .slice(0, limit) keeps the first 5.
      // .slice() returns a NEW array with a copy of that range and leaves the
      // original alone.
      .slice(0, limit)
      // Step 4: keep only the fields the card shows. .map() turns
      //         each huge GitHub repo object into a small one with five fields.
      //         The ( ) around { } make the arrow function return an object.
      // .map() calls the function once for each item and returns a NEW array of the
      // results, the same length as the original.
      .map((repo) => ({
        name: repo.name,
        url: repo.html_url,
        description: repo.description,
        stars: repo.stargazers_count,
        language: repo.language,
      }))
  );
}

// Which languages this user uses most, as counts and percentages.
// Each repo reports one primary language, so I count repos per language. That
// costs zero extra API calls, while GitHub's per-repo byte counts would mean an
// extra request for every repo and drain the rate limit. Top six get a slice,
// the rest go in "Other".
export function languageBreakdown(repos) {
  // Step 1: count repos per language. A Map stores
  // key -> value pairs (language -> repo count). The first time I see a
  // language, get() returns undefined, and ?? 0 starts it at zero.
  // A Map stores key -> value pairs: .get() reads a value (undefined if the key
  // isn't there yet) and .set() writes or overwrites one.
  const counts = new Map();
  for (const repo of ownRepos(repos)) {
    if (repo.language)
      counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
  }

  // Step 2: add up all the counts. .reduce() walks the array
  // carrying a running total that starts at 0. [...counts.values()] turns the
  // Map's values into a normal array first.
  // .reduce() walks the array with a running total and returns one final value.
  // .values() gives me just the counts from the Map.
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  // Nothing to show, so I bail out early, which also avoids dividing by zero.
  if (total === 0) return [];

  // Step 3: sort the languages by count. [...counts] gives
  // [name, count] pairs, ([name, count]) unpacks each pair (destructuring), and
  // the sort puts the biggest first, alphabetical on ties.
  const ranked = [...counts]
    // .map() again: each [name, count] pair becomes a { name, count } object.
    .map(([name, count]) => ({ name, count }))
    // .sort() reorders that new array in place, and .localeCompare() breaks ties by name.
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  // Step 4: the top six languages are shown by name, and everyone
  // else is grouped together as "Other".
  // .slice(0, 6) takes a copy of the first six slots; .slice(6) below copies everyone after them.
  const shown = ranked.slice(0, MAX_LANGUAGES);
  // .reduce() adds up the remaining languages' counts into one number for "Other".
  const otherCount = ranked
    .slice(MAX_LANGUAGES)
    .reduce((sum, lang) => +lang.count, 0);
  // .push() adds one item to the end of the array: it changes this array, which is
  // fine because shown is my own copy from .slice().
  if (otherCount > 0) shown.push({ name: "Other", count: otherCount });

  // Step 5: turn each count into a percentage. { ...lang }
  // copies every field (spread syntax) and adds percent, rounded to one decimal.
  // .map() builds the final NEW array. Math.round() rounds to the nearest whole
  // number, so x1000, round, then /10 leaves one decimal place.
  return shown.map((lang) => ({
    ...lang,
    percent: Math.round((lang.count / total) * 1000) / 10,
  }));
}

// I don't need the full-size original for a small avatar. GitHub avatar URLs
// take a size parameter (s), so I ask for 240px.
function sizedAvatar(url) {
  // The built-in URL class lets me edit the query string safely. searchParams.set()
  // adds or replaces ?s=240 even though GitHub's URLs already have ?v=4.
  // new URL() splits an address into its parts so I can edit one safely,
  // and .toString() hands back the full address as text.
  const avatar = new URL(url);
  avatar.searchParams.set("s", "240");
  return avatar.toString();
}

// The one object the browser receives. It holds only the values the card
// shows, and everything else GitHub sent (email, IDs, dozens of URLs) is
// dropped here.
// "now = new Date()" defaults to the current time, and a test can pass a fixed one.
// new Date() with no arguments returns the current date and time.
export function shapeProfile(user, repos, now = new Date()) {
  return {
    login: user.login,
    // || falls back to the login when the user has no display name (name is null).
    name: user.name || user.login,
    avatarUrl: sizedAvatar(user.avatar_url),
    // ?? null makes a missing bio an explicit null, so the card can simply check
    // "is there a bio?"
    bio: user.bio ?? null,
    profileUrl: user.html_url,
    followers: user.followers,
    following: user.following,
    publicRepos: user.public_repos,
    topRepos: pickTopRepos(repos),
    languages: languageBreakdown(repos),
    // When the data was fetched, so the card can show it.
    // .toISOString() returns the time as UTC text such as
    // "2026-12-18T14:05:00.000Z", which any system can read back.
    fetchedAt: now.toISOString(),
  };
}

// shape.js takes GitHub's huge responses and keeps only what the card needs: profile basics,
// my top five repos by stars, and a language breakdown. They're pure functions
// with no network calls, so they're easy to test.
