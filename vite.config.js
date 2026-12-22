// Vite reads this config file when I run "npm run dev" (the dev server)
// or "npm run build" (the production files in dist/ that get deployed).

// Imports: the official React plugin (a default export, no { }) and two named
// helpers from Vite.
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// A Vite plugin is an object with a name and "hooks", functions Vite calls at
// certain moments. This one serves /api/github from the dev server.
//
// Why: on Vercel, api/github.js runs as a serverless function. In development,
// Vite only serves the front end, so /api/github would lead nowhere. This
// plugin catches those requests and hands them to the same file, so there is
// one handler and nothing to keep in sync.
function githubApi(env) {
  return {
    // The plugin's name, which shows up in Vite's error messages.
    name: "github-api-dev",
    apply: "serve", // dev server only: it is not part of the production build
    // configureServer is a hook Vite calls once when the dev server starts.
    // It hands me the server so I can add "middleware": my own request
    // handlers that run before Vite's.
    configureServer(server) {
      // Any request whose URL starts with
      // /api/github goes to my function instead of Vite's file serving.
      // .use(path, fn) registers fn for every request under the path.
      // Nothing runs until a request actually arrives.
      server.middlewares.use("/api/github", async (req, res) => {
        // Step 1: give the handler the token the same way Vercel does.
        // Vite doesn't copy .env into process.env, but the handler reads
        // process.env.GITHUB_TOKEN exactly as it will on Vercel, so I set it here.
        // The token never touches the client code: only env vars starting with VITE_
        // reach the browser, and this one deliberately doesn't.
        if (env.GITHUB_TOKEN) process.env.GITHUB_TOKEN = env.GITHUB_TOKEN;
        try {
          // Step 2: ssrLoadModule reloads my function whenever I save it,
          // so no server restart.
          // { default: handler } pulls out the default export and names it handler.
          // ssrLoadModule() returns a Promise of the file's exports, freshly loaded from disk.
          const { default: handler } =
            await server.ssrLoadModule("/api/github.js");
          // Step 3: run it with the real request and response.
          await handler(req, res);
        } catch (error) {
          // If my function crashes, answer with a 500 Internal Server Error in JSON instead of
          // leaving the browser hanging, and print the full error in the terminal.
          // console.error() prints the error in the terminal.
          console.error("api/github.js crashed:", error);
          res.statusCode = 500;
          // .setHeader() sets a response header, JSON.stringify() turns the object into
          // text, and .end() sends it and finishes the response.
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              error: "server_error",
              message: "The server function crashed.",
            }),
          );
        }
      });
    },
  };
}

// https://vite.dev/config/
// Passing a function
// gives me "mode" ('development' for npm run dev, 'production' for npm run build),
// which loadEnv needs to pick the right .env files. defineConfig adds editor autocomplete.
export default defineConfig(({ mode }) => {
  // loadEnv reads .env from the folder I ran
  // the command in (process.cwd()). The '' prefix means "load every env var, not
  // just VITE_ ones", so GITHUB_TOKEN is included. It only goes to my plugin,
  // never to the page.
  // process.cwd() returns the folder path
  // the command was run from.
  const env = loadEnv(mode, process.cwd(), "");
  return {
    // react() adds JSX support and instant refresh on save; githubApi(env) is my plugin.
    plugins: [react(), githubApi(env)],
  };
});

// In the dev server, a small Vite plugin sends /api/github
// requests to the same function Vercel runs in production and gives it the token
// from my .env, so one npm run dev runs the front end and the backend together.
