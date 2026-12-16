// The entry point: index.html loads this file with a <script type="module"> tag, and this file starts React.
// "import" pulls code from another file or package. The names in {}
// are specific named exports I'm picking out of that package.
// StrictMode is a wrapper component that adds extra checks while I develop.
import { StrictMode } from 'react'
// createRoot comes from react-dom, the part of React that draws on a web page.
// React describes the UI, and react-dom turns that into real HTML elements.
import { createRoot } from 'react-dom/client'

// A CSS import doesn't give me a variable. It tells Vite to add this stylesheet
// to the page. I load the theme first so its color and font variables exist
// before any component uses them.
import './styles/theme.css'

// No {} here, because App is the file's default export, its one main export.
// App is my top-level component, and every other part of the UI goes inside it.
import App from './App.jsx'

// Step 1: document.getElementById('root') finds the empty <div id="root"> in index.html.
// Step 2: createRoot() makes that div the spot React controls.
// Step 3: .render() draws my components inside it.
// The <App/> syntax is JSX, HTML-like markup that Vite compiles into regular JavaScript function calls.
createRoot(document.getElementById('root')).render(
  // In development, StrictMode runs some of my code twice on purpose so bugs
  // like missing cleanup show up early. It's removed from the production build,
  // so users never pay for it.
  <StrictMode>
    <App/>
  </StrictMode>,
)