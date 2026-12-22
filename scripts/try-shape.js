// Feeds fake data into shape.js and prints what it returns,
// with no browser and no network.
// Run it from the project root with: node scripts/try-shape.js

// These are named imports: the names in { } match the exports in shape.js.
// ../ goes up one folder, because this file is in scripts/ and shape.js is in server/.
import { isValidUsername, shapeProfile } from "../server/shape.js";

// A fake user with only the fields shape.js reads. name is
// null on purpose, to prove the fallback to the login works.
const user = {
  login: "octo-dev",
  name: null,
  avatar_url: "https://avatars.githubusercontent.com/u/1?v=4",
  bio: "Building small things.",
  html_url: "https://github.com/octo-dev",
  followers: 12,
  following: 3,
  public_repos: 5,
};

// A small helper: one arrow function that builds a
// fake repo per line. fork and pushed have default values, so I only pass them
// when a test needs them. The ( ) around { } make it return the object.
const repo = (
  name,
  stars,
  language,
  fork = false,
  pushed = "2026-01-01T00:00:00Z",
) => ({
  name,
  html_url: "https://github.com/octo-dev/" + name,
  description: null,
  stargazers_count: stars,
  language,
  fork,
  pushed_at: pushed,
});

// Each fake repo tests one rule:
//   - "site" and "tool" tie on 4 stars, and "tool" was pushed later, so it should win
//   - "big-fork" has the most stars but is a fork, so it must be ignored
//   - "notes" has no language, so it shouldn't show in the language breakdown
const repos = [
  repo("api", 9, "JavaScript"),
  repo("site", 4, "JavaScript"),
  repo("tool", 4, "Python", false, "2026-06-01T00:00:00Z"),
  repo("big-fork", 4000, "C", true),
  repo("notes", 0, null),
];

// JSON.stringify(value, null, 2) prints the
// object as indented text so I can read it.
// JSON.stringify() turns an object into a string.
// console.log() prints what I give it to the terminal.
console.log(JSON.stringify(shapeProfile(user, repos), null, 2));

// Username validation check: good names should print true, every bad one false.
// 'x'.repeat(40) is one character over GitHub's limit, and padEnd(16) lines up the column.
console.log("\nUsername checks:");
// 'x'.repeat(40) returns a NEW string with "x" repeated 40 times.
for (const name of [
  "JoshuaMColon",
  "a-b",
  "-bad",
  "bad-",
  "a--b",
  "../orcs/x",
  "",
  "x".repeat(40),
]) {
  // .padEnd(16) returns a NEW string filled out with spaces to 16 characters.
  console.log(JSON.stringify(name).padEnd(16), isValidUsername(name));
}
