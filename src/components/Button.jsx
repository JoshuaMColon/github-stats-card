// src/components/Button.jsx: the one button component the whole app uses.
// Think of components as party members: each one has a single job and returns
// JSX, the part of the screen it draws. Props (properties) are the gear I hand a
// party member, written like attributes: <Button tip="..." onClick={...}>Search</Button>.
// React passes them to the function as a single object.

// Like a character who always carries their own outfit: importing the CSS here
// means wherever Button shows up, its styles come with it.
import './Button.css'

// Like giving every item in an inventory the same tooltip system: every
// clickable thing in the app goes through this component, so every button gets
// a tooltip. Pass "tip" and the CSS does the rest. Give it an "href" and it
// renders a link that looks and behaves the same.
//
// Unpacking the gear: the { ... } in the parameter list "de-structures" the props
// object, pulling each prop into its own variable. "= 'center'" is the default
// loadout when a prop isn't passed.
export default function Button({
  tip,
  tipAlign = 'center', // 'center' | 'start' | 'end', where the tooltip sits
  variant = 'primary', // 'primary' | 'ghost' | 'chip', like picking a skin
  href,
  // children is a special prop, like the item slotted inside a container:
  // whatever I put between <Button> and </Button>, like the word "Search".
  children,
  // ..rest is the backpack for everything else (onClick, type, aria-*), so I
  // can pass it straight through to the real element below.
  ...rest
}) {
  // Like stacking modifiers on a base material: build the class list from the
  // props, e.g. "btn btn--chip btn--tip-start". The CSS has a rule for each one.
  const className = 'btn btn--' + variant + ' btn--tip-' + tipAlign

  // Like a door that opens to another map instead of a menu option: if an href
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

  // Like setting a safe default keybind: a plain <button> inside a form submits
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