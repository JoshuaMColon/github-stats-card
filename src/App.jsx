// src/App.jsx: my top-level component, the whole page. Think of App as the
// party leader: it holds the lookup state and decides which party member steps
// up, with a header, the search bar, and a "stage" that shows the right view
// for the current status.

// Like assembling the party before a raid: named imports from React and my own
// files (in { }), and default imports for my components (no { }, one main
// export per file).
import { useEffect } from 'react'
import { APP_NAME, DEFAULT_USERNAME, EXAMPLE_USERNAMES } from './config.js'
import { useProfile } from "./hooks/useProfile.js";
import CardSkeleton from './components/CardSkeleton.jsx'
import ErrorState from './components/ErrorState.jsx'
import SearchBar from './components/SearchBar.jsx'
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

  // Like BeginPlay: useEffect runs after the page is drawn. The [load] at the end
  // is the "dependency list": React re-runs the effect only when something in it
  // changes. load never changes (useCallback in the hook), so this runs once, on
  // first load, and sends a shadow to fetch my own profile so the demo works immediately.
  useEffect(() => {
    load(DEFAULT_USERNAME)
  }, [load])

  return (
    <main className="app">
      <header className="app__header">
        {/* Like set dressing that needs no subtitle: alt="" because the logo is
            decoration and the title next to it says the name. "/icon.svg" is
            served from the public folder. */}
        <img className="app__logo" src="/icon.svg" alt="" />
        <div>
          <h1 className="app__title">{APP_NAME}</h1>
          <p className="app__tagline">Any public GitHub profile, on one card.</p>
        </div>
      </header>

      {/* Props are gear the leader hands down to a party member. I hand SearchBar 
          my load function as onSearch, so searching just calls load with the name. */}
      <SearchBar onSearch={load} defaultValue={DEFAULT_USERNAME} examples={EXAMPLE_USERNAMES} />

      {/* Like a fighting game stage where only one fighter stands at a time: the stage shows exactly
          one view, picked by status. "condition && <Thing />" is JSX's way of saying "show Thing only
          when the condition is true"; when it's false, nothing renders. aria-live tells screen readers
          when the content here changes, and aria-busy marks it as loading. */}
      <section className="app__stage" aria-live="polite" aria-busy={status === 'loading'}>
        {status === 'loading' && <CardSkeleton />}
        {/* Like a "Retry from checkpoint" button: onRetry gets an arrow function, so "Try again" repeats
            the last lookup. */}
        {status === 'error' && <ErrorState error={error} onRetry={() => load(username)} />}
        {/* Temporary, like a debug print on screen: show the raw JSON until the card exists (Part 6).
            JSON.stringify(data, null, 2) turns the object into indented text. */}
        {status === 'success' && <pre className="debug">{JSON.stringify(data, null, 2)}</pre>}
      </section>

      <footer className="app__footer">React + Vite · GitHub REST API · hosted on Vercel</footer>
    </main>
  )
}

// App is the page. It gets the lookup state from my useProfile hook, loads my profile on start
// with useEffect, and shows the skeleton, the error or the card depending on the status.
