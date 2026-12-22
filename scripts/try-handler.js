// Calls my serverless function straight from Node with a fake request and
// response, so I can test it without a browser or dev server.
// Run it from the project root with: node scripts/try-handler.js

// A default import (no { }): handler is api/github.js's one main export.
import handler from "../api/github.js";

// call() acts as the web server for one request: it builds a fake req and res
// and passes them to the handler.
// Step 1: a fake request. The handler only reads req.method and req.url.
// Step 2: a fake response with the three things the handler uses (statusCode,
//         setHeader(), end()). Instead of sending anything over the network,
//         they just record what the handler wrote.
// Step 3: run the handler and return the recording. "async" because the
//         handler is async, and "await" waits for it to finish.
async function call(path) {
  const req = { method: "GET", url: path };
  const result = { headers: {} };
  const res = {
    statusCode: 200,
    // Header names aren't case-sensitive, so I store them lowercase.
    // .toLowerCase() returns a NEW all-lowercase string, so "Content-Type" and
    // "content-type" are stored the same way.
    setHeader: (name, value) => (result.headers[name.toLowerCase()] = value),
    // JSON.parse() turns JSON text back into an object I can read.
    end: (body) => (result.body = JSON.parse(body)),
  };
  await handler(req, res);
  return {
    status: res.statusCode,
    cache: result.headers["cache-control"],
    body: result.body,
  };
}

// Test 1: a real user, so I expect 200 and the long cache rule.
// Top-level "await" works because this file is an ES module.
const ok = await call("/api/github?username=JoshuaMColon");
// languages?.length keeps this line from crashing if the call failed and there's no languages array.
console.log(
  " login:",
  ok.body.login,
  "| repos:",
  ok.body.publicRepos,
  "| languages:",
  ok.body.languages?.length,
);

// Tests 2 and 3: a path trick in the username (expect 400, GitHub never called)
// and a user who doesn't exist (expect 404). encodeURIComponent makes
// odd characters like / and . safe inside a query string.
for (const username of ["../orcs/x", "this-user-should-not-exist-9f3a1c7"]) {
  // encodeURIComponent() returns a NEW string with characters like / ? & escaped,
  // so they can't break the query string.
  const bad = await call(
    "/api/github?username=" + encodeURIComponent(username),
  );
  console.log(username, "->", bad.status, bad.body.error, "|", bad.cache);
}
