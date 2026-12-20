// src/hooks/useProfile.js: my custom hook that runs a profile lookup.
// A hook is like a reusable ability a party member can equip: a function whose
// name starts with "use" and that uses React's built-in hooks inside.
// Putting all the loading logic here keeps it in one place.

// The React hooks I equip:
//   useState     an HP bar: it remembers a value, and changing it redraws the screen
//   useEffect    a "run after the frame is drawn" event, like BeginPlay
//   useRef       a pocket that remembers a value WITHOUT redrawing when it changes
//   useCallback  keeps the same function between renders instead of making a new one
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchProfile } from "../lib/api.js";

// Like an enemy behavior state machine (patrol, chase, attack), the lookup is only
// ever in one named state:
//    idle -> loading -> success | error
// Components read "status" and render the matching view, so they never juggle
// separate loading/error/data flags that could disagree.
export function useProfile() {
  // useState is my HP bar: it returns the current value and a setter, and
  // calling the setter redraws the screen. [state, setState] unpacks that pair,
  // and the object passed in is the starting value: nothing has happened yet.
  const [state, setState] = useState({
    status: "idle",
    username: "",
    data: null,
    error: null,
  });
  // useRef is a pocket ({ current: ... }) that survives re-renders. I keep the
  // current request's AbortController in it. It doesn't need to redraw anything,
  // which is why it's a ref and not state.
  const controllerRef = useRef(null);

  // load(username) starts a lookup. useCallback(fn, []) hands back the same
  // function every render ([] = never rebuild it). That matters because App's
  // useEffect lists load as a dependency, and a new function each render would
  // retrigger that effect over and over.
  const load = useCallback(async (username) => {
    // Step 1: recall any scout still out scouting. An AbortController cancels
    // a fetch: I pass controller.signal to fetch, and controller.abort() stops it.
    // Without this, a slow old search could return after a newer one and put the
    // wrong person on the card. ?. means "only if there is one".
    controllerRef.current?.abort();
    // new AbortController() hands me a recall horn: its .signal travels with the request
    // and .abort() calls the request back. Neither one returns anything I need.
    const controller = new AbortController();
    controllerRef.current = controller;

    // Step 2: switch to "loading". setState redraws, so the skeleton shows right away.
    setState({ status: "loading", username, data: null, error: null });
    // Step 3: send the new scout and keep playing. "await" pauses only this
    // function until fetchProfile's Promise settles; the page stays responsive.
    try {
      const data = await fetchProfile(username, controller.signal);
      // Step 4a: the scout came back with loot. Store it and the card appears.
      setState({ status: "success", username, data, error: null });
    } catch (error) {
      // A recalled scout was replaced by a newer one, so there's nothing to show.
      if (error.name === "AbortError") return;
      // Step 4b: the scouting failed. Store the error and the message appears.
      setState({ status: "error", username, data: null, error });
    }
  }, []);

  // Like EndPlay cleanup: useEffect(fn, []) runs once after the component first
  // appears, and the function it returns runs when the component is removed.
  // Here that cleanup recalls any scout still out, so a late answer never
  // updates a component that's gone.
  useEffect(() => () => controllerRef.current?.abort(), []);

  // Hand back the whole status window plus the ability/ { ...state, load } copies
  // status, username, data and error and adds load, so callers can write:
  // const { status, data, load } = useProfile()
  return { ...state, load };
}
