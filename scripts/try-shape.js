// Like a test map in Unreal: I drop fake data in and watch what
// shape.js does, with no browser and no network.
// Run it from the project root with: node scripts/try-shape.js

// Like pulling two specific tools from the toolbox: these are names imports.
// ../ goes up one folder, because this file is in scripts/ and shape.js is in server/.
import { isValidUsername, shapeProfile } from "../server/shape.js";

// A training dummy: a fake user with only the fields shape.js reads. name is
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

// Like a spawner Blueprint for test enemies: one arrow function that builds a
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

// Each dummy tests one rule, like small obstacle course:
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

// Like opening the debug console: JSON.stringify(value, null, 2) prints the
// object as indented text so I can read it.
// JSON.stringify() packs an object into a text crate for shipping: it returns a string.
// console.log() is the debug console: it prints what I give it to the terminal.
console.log(JSON.stringify(shapeProfile(user, repos), null, 2));

// The gate-guard drill: good names should print true, every bad one false.
// 'x'.repeat(40) is one character over GitHub's limit, and padEnd(16) lines up the column.
console.log("\nUsername checks:");
// 'x',repeat(40) is a copy machine: it returns a NEW string with the text 40 times over.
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
  // .padEnd(16) adds spacer tiles: it returns a NEW string filled out with spaces to 16 characters.
  console.log(JSON.stringify(name).padEnd(16), isValidUsername(name));
}
