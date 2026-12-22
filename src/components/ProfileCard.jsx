// src/components/ProfileCard.jsx: the finished card: avatar, name, bio, stats,
// language bar and top repos. It only displays the profile it receives as a
// prop; all fetching and loading logic lives elsewhere.

// Default imports ot my other
// components, plus the card's own CSS.
import Button from './Button.jsx'
import LanguageBar from './LanguageBar.jsx'
import RepoList from './RepoList.jsx'
import "./ProfileCard.css";

// Big numbers are shown short ("12.4K") with the exact number in the tooltip:
// Intl.NumberFormat is the browser's built-in number formatter.
//    compact turns 12400 into "12.4K" for the tile
//    exact turns 12400 into "12,400" for the hover text
// I create the formatters once,
// outside the component, because the component function runs on every render.
const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const exact = new Intl.NumberFormat("en");

// A small component private to this
// file, so it isn;t exported. dt/dd (term/definition) is the HTML pair for
// "label: value" inside a <dl>. The CSS flips them visually so the number sits on top.
// .format() runs a number through the formatter and returns the display text
// (12400 becomes "12.4K"). It never changes the number itself.
function Stat({ label, value }) {
  return (
    <div className="stat">
      <dt className="stat__label">{label}</dt>
      <dd className="stat__value" title={exact.format(value)}>
        {compact.format(value)}
      </dd>
    </div>
  );
}

// A pure display component: it only turns data into markup.
// Profile data comes in as the profile prop and markup goes out. All fetching
// and loading logic lives elsewhere, which keeps this file easy to read and restyle.
export default function ProfileCard({ profile }) {
  // The server sends an ISO
  // timestamp, and I show it as a short local time like "9:17 AM".
  // new Date() turns the ISO text into a date object, and .toLocaleTimeString() isa  clock
  // set to the visitor's region: it returns text like "9:17 AM".
  const fetchedTime = new Date(profile.fetchedAt).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    // <article> is the HTML element for a standalone piece of content.
    // aria-labelledby names the whole card after the heading with id="card-name"
    // (the person's name).
    <article className="card" aria-labelledby="card-name">
      {/* A decorative strip at the top of the card, and aria-hidden keeps screen readers from
          announcing it. */}
      <div className="card__banner" aria-hidden="true" />

      {/* The avatar overlaps the banner, then the name and @login. width and
          height reserve the space before the image loads, so nothing jumps. */}

      <header className="card__header">
        <img
          className="card__avatar"
          src={profile.avatarUrl}
          alt={"Avatar of " + profile.login}
          width="96"
          height="96"
        />
        <div className="card__id">
          <h2 className="card__name" id="card-name">
            {profile.name}
          </h2>
          <a className="card__login" href={profile.profileUrl} target="_blank" rel="noreferrer">
            @{profile.login}
          </a>
        </div>
      </header>

      {/* Not everyone writes a bio. The server sends null when there isn't one, and "profile.bio && ..."
          renders the paragraph only when there is. */}
      {profile.bio && <p className="card__bio">{profile.bio}</p>}

      {/* Three stat tiles, each a <Stat> from above, with label and value handed over as props. */}
      <dl className="card__stats">
        <Stat label="Followers" value={profile.followers} />
        <Stat label="Following" value={profile.following} />
        <Stat label="Public repos" value={profile.publicRepos} />
      </dl>

      {/* Each section passes its slice of the data down to a child component. */}
      <section className="card__section">
        <h3 className="card__label">Languages</h3>
        <LanguageBar languages={profile.languages} />
      </section>

      <section className="card__section">
        <h3 className="card__label">Top repositories</h3>
        <RepoList repos={profile.topRepos} />
      </section>
      
      {/* Footer: when the data was fetched, and a link out to GitHub. It uses the href form of
          my Button, so it has a tooltip like every button. */}
      <footer className="card__foot">
        <span className="card__fetched">Fetched {fetchedTime}</span>
        <Button href={profile.profileUrl} variant="ghost" tipAlign="end" tip="Open this profile on GitHub">
          View on GitHub ↗
        </Button>
      </footer>
    </article>
  );
}

// ProfileCard only displays data. It gets the shaped profile as a prop,
// formats the numbers, and hands the languages and repos to smaller components. All the fetching happens
// elsewhere.