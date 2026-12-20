// src/component/CardSkeleton.jsx: the grey "loading" version of the card.
// Think of it like a loading screen that already shows the map layout: an
// outline of the card while the data loads feels faster than a spinner and stops
// the page from jumping when the real card arrives.

// Like a stand-in mannequin: this component takes no props, so it always looks the same.
export default function CardSkeleton() {
  return (
    // Like reusing a mesh with a placeholder material: "card" reuses the real
    // card's frame from ProfileCard.css. role="status" lets screen readers
    // announce it, and the hidden text says what's happening.
    <div className="card skeleton" role="status">
      <span className="sr-only">Loading profile...</span>
      {/* Grey blocks where the avatar circle, name and @login will spawn */}
      <div className="skeleton__head">
        <div className="skeleton__block skeleton__avatar" />
        <div className="skeleton__lines">
          {/* Like filling in a struct, not typing a string: in JSK, style takes an
              object. The outer { } means "JavaScript here" and the inner { } is
              the object itself. */}
          <div className="skeleton__block" style={{ width: "55%" }} />
          <div className="skeleton__block" style={{ width: "35%" }} />
        </div>
      </div>
      {/* Bio line, then three empty stat slots, like greyed-out HUD panels */}
      <div className="skeleton__block" style={{ width: "90%" }} />
      <div className="skeleton__stats">
        <div className="skeleton__block" />
        <div className="skeleton__block" />
        <div className="skeleton__block" />
      </div>
      {/* Language bar, then two repo rows. A plain number in style means pixels. */}
      <div className="skeleton__block" style={{ height: 14 }} />
      <div className="skeleton__block" style={{ height: 64 }} />
      <div className="skeleton__block" style={{ height: 64 }} />
    </div>
  );
}

// While the request runs, I show a skeleton in the shape of the card,
// so the layout doesn't jump when the real data arrives.
