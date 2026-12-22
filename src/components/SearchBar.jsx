// src/components/SearchBar.jsx: the search form with the example chips.

// A named import and a default import:
// useState is a named export of React (in { }); Button is my own default export.
import { useState } from "react";
import Button from "./Button.jsx";

// SearchBar only keeps track of what's typed. The actual loading happens in
// App, which passes its load function down as a prop called onSearch.
// Props:
//   onSearch     function to call with a cleaned-up username
//   defaultValue what the box starts with (my username)
//   examples     the list of names for the chips (from config.js)
export default function SearchBar({
  onSearch,
  defaultValue = "",
  examples = [],
}) {
  // A "controlled input": React state holds the text instead of the input
  // keeping it itself. useState stores the text, and every keystroke calls
  // setValue, which re-renders the input with the new text.
  const [value, setValue] = useState(defaultValue);

  // People
  // paste "@name" all the time, so I strip a leading @ and spaces. .trim()
  // removes spaces at both ends, and /^@/ matches an "@" only at the very start (^).
  // The server does the real validation. The browser can be bypassed, the server can't.
  // .trim() returns a NEW string without spaces at both ends. .replace()
  // returns a NEW string with the match replaced, and the original
  // stays as-is.
  const clean = (text) => text.trim().replace(/^@/, "");

  // Runs when the form is submitted (Enter key or
  // the Search button).
  function handleSubmit(event) {
    // Step 1: stop the browser's default form behavior, which would reload the
    // page.
    // event.preventDefault() cancels the browser's built-in reaction to this event; it returns
    // nothing.
    event.preventDefault();
    // Step 2: tidy up what was typed.
    const username = clean(value);
    // Step 3: search, unless the box is empty, so I never send a pointless request.
    if (username) onSearch(username);
  }

  // An example chip fills the box and searches in one click.
  function pick(username) {
    setValue(username);
    onSearch(username);
  }

  return (
    // onSubmit={handleSubmit}
    // passes the function itself (no parentheses), so React calls it later.
    // role="search" tells screen readers this form is the page's search.
    <form className="search" role="search" onSubmit={handleSubmit}>
      {/* A label screen
          readers announce, hidden visually because the design shows the "@".
          htmlFor is JSX's name for "for", linking it to the input with id="username". */}
      <label className="sr-only" htmlFor="username">
        GitHub username
      </label>
      <div className="search__row">
        {/* Pure decoration: aria-hidden makes screen readers skip the "@" */}
        <span className="search__at" aria-hidden="true">
          @
        </span>
        {/* A controlled input: value={value} makes the input
            show my state, and onChange runs on every keystroke (event.target is
            the input, .value its new text). Usernames aren't words, so I turn off
            autocomplete, auto-capitals and spellcheck. maxLength 40 allows a
            39-character name plus a pasted "@". */}
        <input
          id="username"
          className="search__input"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="github username"
          maxLength={40}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        {/* The confirm button: type="submit" makes clicking it submit the form */}
        <Button type="submit" tip="Look up this GitHub user" tipAlign="end">
          Search
        </Button>
      </div>
      <div className="search__examples">
        <span>Try</span>
        {/* .map() returns a NEW array, turning each name into a Button, so I get one
                                chip per example. The key prop is a unique ID that React uses to tell
                                list items apart between renders; the names are unique, so they work.
                                onClick={() => pick(name)} is an arrow function, so pick runs on
                                click, not while rendering. */}
        {examples.map((name) => (
          <Button
            key={name}
            variant="chip"
            tipAlign="start"
            tip="Show this profile"
            onClick={() => pick(name)}
          >
            {name}
          </Button>
        ))}
      </div>
    </form>
  );
}

// SearchBar is a controlled form. React state holds the text,
// submitting cleans it up and calls the search function App passed in, and the
// example chips are made with .map() over a list from config.js.
