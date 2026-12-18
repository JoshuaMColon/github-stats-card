// vite.config.js is like the project settings panel in Unreal: Vite reads it
// when I run "npm run dev" (the training dojo) or "npm run build" (the packaged
// files in dist/ that go to the arena).

// Imports: the official React plugin (a default export, no { }) and two named
// helpers from Vite.
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// A Vite plugin is like the engine plugin: an object with a name and "hooks",
// functions Vite calls at certain moments. This one opens a quest-giver booth
// inside the dojo.
//
// Why: in the Vercel arena, api/github.js runs as a serverless function. In the dojo,
// Vite only serves the front end, so /api/github would lead nowhere. This
// plugin catches those requests and hands them to the same file. One NPC, two
// maps, nothing to keep in sync.
function githubApi(env) {
  return {
    // Shows up in Vite's error messages, like a plugin name in the crash log.
    name: "github-api-dev",
    apply: "serve", // dojo only: it is not part of the production build
    //configureServer is a hook Vite calls once when the dev server starts, like
    // BeginPlay. It hands me the server so I can add "middleware": my own request
    // handlers that run before Vite's.
    configureServer(server) {
      // Like a trigger volume at a doorway: any request whose URL starts with
      // /api/github goes to my function instead of Vite's file serving.
      // .use(path, fn) places that trigger volume: it registers fn for every request under
      // the path. Nothing runs until a request actually walks through.
      server.middlewares.use("/api/github", async (req, res) => {
        // Step 1: hand the NPC the guild pass the same way the arena does.
        // Vite doesn't copy .env into process.env, but the handler reads
        // process.env.GITHUB_TOKEN exactly as it will on Vercel, so I set it here.
        // The pass never touches the client code: only env vars starting with VITE_
        // reach the browser, and this on deliberately doesn't.
        if (env.GITHUB_TOKEN) process.env.GITHUB_TOKEN = env.GITHUB_TOKEN;
        try {
          // Step 2: like hot reload in the editor, ssrLoadModule reloads my function whenever I save it,
          // so no server restart.
          // { default: handler } pulls out the default export and names it handler.
          // ssrLoadModule() returns a Promise of the file's exports, freshly loaded from disk.
          const { default: handler } =
            await server.ssrLoadModule("/api/github.js");
          // Step 3: run it with the real request and response.
          await handler(req, res);
        } catch (error) {
          // If my function crashes, answer with a 500 Internal Server Error in JSON instead of
          // leaving the browser hanging, and print the full error in the terminal, like a crash report.
          // console.error() prints a red line in the terminal, like Unreal's output log.
          console.error("api/github.js crashed:", error);
          res.statusCode = 500;
          // .setHeader() labels the box, JSON.stringify() packs the object into text, and
          // .end() seals the box and sends it.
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
// Like choosing Development or Shipping build configuration: passing a function
// gives me "mode" ('development' for npm run dev, 'production' for npm run build),
// which loadEnv needs to pick the right .env files. defineConfig adds editor autocomplete.
export default defineConfig(({ mode }) => {
  // Opening the locked inventory chest: loadEnv reads .env from the folder I ran
  // the command in (process.cwd()). The '' prefix means "load every env var, not
  // just VITE_ ones", so GITHUB_TOKEN is included. It only goes to my plugin,
  // never to the page.
  // process.cwd() is asking "which room am I standing in?": it returns the folder path
  // the command was run from.
  const env = loadEnv(mode, process.cwd(), "");
  return {
    // react() adds JSK support and instant refresh on save; githubApi(env) is my plugin.
    plugins: [react(), githubApi(env)],
  };
});

// In the dev server, a small Vite plugin sends /api/github
// requests to the same function Vercel runs in production and gives it the token
// from my .env, so one npm run dev runs the front end and the backend together.
