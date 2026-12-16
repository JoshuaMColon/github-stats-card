// App.jsx holds my top-level component. For now it's a placeholder so I can see
// the theme working. Later parts replace this file with the real page.

// A named import: APP_NAME is one of the values config.js exports by name,
// so it goes inside {}.
import { APP_NAME } from "./config.js";

// A React component is a JavaScript function that returns what should appear on
// screen. Its name must start with a capital letter so React can tell it apart
// from plain HTML tags like <main> or <h1>.
// "export default" makes App this file's one main export, which is why
// main.jsx imports it without {}.
export default function APP() {
  // The markup in return ( ... ) is JSX. It looks like HTML, but Vite compiles
  // each tag into a JavaScript call that creates that element.
  return (
    // JSX uses className instead of class, because "class" is a reserved word
    // in JavaScript. The styles for "app" arrive in Part 5.
    <main className="app">
      {/* Curly braces drop a JavaScript value into the markup.
          Here they insert the APP_NAME text from config.js. */}
      <h1>{APP_NAME}</h1>
      <p>The project is set up. The card comes next.</p>
    </main>
  );
}
