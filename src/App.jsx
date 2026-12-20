// src/App.jsx: my top-level component, the whole page. Think of App as the
// party leader: it holds the lookup state and decides which party member steps
// up, with a header, the search bar, and a "stage" that shows the right view
// for the current status.

// Like assembling the party before a raid: named imports from React and my own
// files (in { }), and default imports for my components (no { }, one main
// export per file).
import { useProfile } from "./hooks/useProfile.js";
// Like loading the level's lighting setup: importing the CSS adds the page layout styles.
import "./styles/app.css";

// "export default" makes App this file's main export; main.jsx renders it.
export default function App() {
  // Like the leader reading the party's status window: everything about the
  // current lookup comes from my custom hook. The { } on the left "de-structures"
  // the object it returns into separate variables:
  //    status    'idle' | 'loading' | 'success' | 'error'
  //    username   who we looked up last
  //    data       the shaped profile, when status is 'success'
  //    error      the ApiError, when status is 'error'
  //    load       the function that starts a new lookup
  // Like an HP bar redrawing the HUD, whenever the hook's state changes React
  // runs App again and the screen updates.
  const { status, username, data, error, load } = useProfile();
}
