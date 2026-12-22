// src/App.jsx: my top-level component, the whole page. App holds the lookup
// state and renders the header, the search bar, and a "stage" that shows the
// right view for the current status.

// Named imports from React and my own
// files (in { }), and default imports for my components (no { }, one main
// export per file).
import { useEffect } from 'react'
import { APP_NAME, DEFAULT_USERNAME, EXAMPLE_USERNAMES } from './config.js'
import { useProfile } from "./hooks/useProfile.js";
import CardSkeleton from './components/CardSkeleton.jsx'
import ErrorState from './components/ErrorState.jsx'
import ProfileCard from './components/ProfileCard.jsx'
import SearchBar from './components/SearchBar.jsx'
// A CSS import adds this stylesheet to the page, the same as a <link> tag in index.html.
import "./styles/app.css";

// "export default" makes App this file's main export; main.jsx renders it.
export default function App() {
  // Everything about the
  // current lookup comes from my custom hook. The { } on the left "de-structures"
  // the object it returns into separate variables:
  //    status    'idle' | 'loading' | 'success' | 'error'
  //    username   who we looked up last
  //    data       the shaped profile, when status is 'success'
  //    error      the ApiError, when status is 'error'
  //    load       the function that starts a new lookup
  // Whenever the hook's state changes, React runs App again and updates the
  // page, so I never touch the DOM myself.
  const { status, username, data, error, load } = useProfile();

  // useEffect runs after the component is rendered. The [load] at the end
  // is the "dependency list": React re-runs the effect only when something in it
  // changes. load never changes (useCallback in the hook), so this runs once, on
  // first load, and fetches my own profile so the demo works immediately.
  useEffect(() => {
    load(DEFAULT_USERNAME)
  }, [load])

  return (
    <main className="app">
      <header className="app__header">
        {/* alt="" because the logo is
            decoration and the title next to it says the name. "/icon.svg" is
            served from the public folder. */}
        <img className="app__logo" src="/icon.svg" alt="" />
        <div>
          <h1 className="app__title">{APP_NAME}</h1>
          <p className="app__tagline">Any public GitHub profile, on one card.</p>
        </div>
      </header>

      {/* Props are the values passed into a component, like arguments to a function. I pass SearchBar
          my load function as onSearch, so searching just calls load with the name. */}
      <SearchBar onSearch={load} defaultValue={DEFAULT_USERNAME} examples={EXAMPLE_USERNAMES} />

      {/* The stage shows exactly
          one view, picked by status. "condition && <Thing />" is JSX's way of saying "show Thing only
          when the condition is true"; when it's false, nothing renders. aria-live tells screen readers
          when the content here changes, and aria-busy marks it as loading. */}
      <section className="app__stage" aria-live="polite" aria-busy={status === 'loading'}>
        {status === 'loading' && <CardSkeleton />}
        {/* onRetry gets an arrow function, so "Try again" repeats
            the last lookup. */}
        {status === 'error' && <ErrorState error={error} onRetry={() => load(username)} />}
        {/* On success, the shaped data goes to ProfileCard as its profile prop. */}
        {status === 'success' && <ProfileCard profile={data} />}
      </section>

      <footer className="app__footer">React + Vite · GitHub REST API · hosted on Vercel</footer>
    </main>
  )
}

// App is the page. It gets the lookup state from my useProfile hook, loads my profile on start
// with useEffect, and shows the skeleton, the error or the card depending on the status.
