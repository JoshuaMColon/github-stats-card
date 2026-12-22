// src/components/Button.jsx: the one button component the whole app uses.
// A component is a function that returns JSX, the markup it draws on screen.
// Props (properties) are the values passed into it, written like HTML
// attributes: <Button tip="..." onClick={...}>Search</Button>.
// React passes them to the function as a single object.

// Importing the CSS here
// means wherever Button shows up, its styles come with it.
import './Button.css'

// Every
// clickable thing in the app goes through this component, so every button gets
// a tooltip. Pass "tip" and the CSS does the rest. Give it an "href" and it
// renders a link that looks and behaves the same.
//
// The { ... } in the parameter list destructures the props
// object, pulling each prop into its own variable. "= 'center'" is the default
// value used when a prop isn't passed.
export default function Button({
  tip,
  tipAlign = 'center', // 'center' | 'start' | 'end', where the tooltip sits
  variant = 'primary', // 'primary' | 'ghost' | 'chip', which style to use
  href,
  // children is a special prop:
  // whatever I put between <Button> and </Button>, like the word "Search".
  children,
  // ...rest collects every other prop (onClick, type, aria-*), so I
  // can pass it straight through to the real element below.
  ...rest
}) {
  // Build the class list from the
  // props, e.g. "btn btn--chip btn--tip-start". The CSS has a rule for each one.
  const className = 'btn btn--' + variant + ' btn--tip-' + tipAlign

  // If an href
  // was given, render a link. data-tip carries the tooltip text for the CSS.
  // target="_blank" opens a new tab, and rel="noreferrer" stops that tab from
  // getting a handle back to my page.
  // {..rest} spreads the remaining props into the element as attributes.
  if (href) {
    return (
      <a className={className} data-tip={tip} href={href} target="_blank" rel="noreferrer"
      {...rest}>
        {children}
      </a>
    )
  }

  // A plain <button> inside a form submits
  // the form, so I default to type="button". Since {...rest} comes after it,
  //the search button's type="submit" overrides this default.
  return (
    <button className={className} data-tip={tip} type="button" {...rest}>
      {children}
    </button>
  )
}

// Every button and button-style link in the app is this one
// component. It takes a tip prop and puts it in a data attribute that the CSS
// shows as a tooltip, so no button can be missing one.